import type { CSSProperties } from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile } from "remotion";
import type {
  ImageLayerV1,
  LayerV1,
  RenderProjectV1,
  TextLayerV1,
  VideoLayerV1,
} from "@vedit/contracts";

import { useLayerEffects } from "./effects/composer.ts";

const assertAbsoluteTiming = (
  layer: RenderProjectV1["layers"][number],
  fps: number,
): { from: number; durationInFrames: number } => {
  if (layer.start.type !== "absolute" || layer.end.type !== "absolute") {
    throw new Error(
      `Layer "${layer.id}" uses non-absolute timing. MVP render-core only supports absolute start/end expressions.`,
    );
  }

  // Keep layer lifetimes half-open at fractional-frame scene boundaries.
  // Matching ceil boundaries prevents the outgoing and incoming scenes from
  // both rendering on the same presentation frame.
  const from = Math.ceil(layer.start.sec * fps);
  const endFrame = Math.ceil(layer.end.sec * fps);
  const durationInFrames = Math.max(1, endFrame - from);

  return { from, durationInFrames };
};

const getTextLayerStyle = (layer: TextLayerV1): CSSProperties => {
  const textAlign = layer.style?.textAlign ?? layer.textAlign;
  const horizontalTransform =
    textAlign === "center" ? "translateX(-50%)" : textAlign === "right" ? "translateX(-100%)" : undefined;
  const verticalTransform =
    layer.style?.verticalAnchor === "center"
      ? "translateY(-50%)"
      : layer.style?.verticalAnchor === "bottom"
        ? "translateY(-100%)"
        : undefined;

  return {
    position: "absolute",
    left: layer.position.x,
    top: layer.position.y,
    transform: combineTransforms(horizontalTransform, verticalTransform),
    color: layer.color,
    fontFamily: layer.fontFamily,
    fontSize: layer.fontSize,
    textAlign,
    whiteSpace: "pre-wrap",
    lineHeight: layer.style?.lineHeight ?? 1.1,
    fontWeight: layer.style?.fontWeight ?? 700,
    letterSpacing: layer.style?.letterSpacing,
    textTransform: layer.style?.textTransform,
    fontStyle: layer.style?.fontStyle,
    overflowWrap: layer.style?.overflowWrap ?? "anywhere",
    textShadow: layer.style?.textShadow,
    width: layer.style?.width,
    height: layer.style?.height,
    maxWidth: layer.style?.maxWidth,
    padding: layer.style?.padding,
    background: layer.style?.background,
    backgroundColor: layer.style?.backgroundColor,
    border: layer.style?.border,
    borderRadius: layer.style?.borderRadius,
    boxShadow: layer.style?.boxShadow,
    boxSizing: "border-box",
  };
};

const combineTransforms = (...transforms: Array<string | undefined>): string | undefined => {
  const filtered = transforms.filter((transform): transform is string => Boolean(transform && transform.length > 0));
  return filtered.length > 0 ? filtered.join(" ") : undefined;
};

const combineFilters = (...filters: Array<string | undefined>): string | undefined => {
  const filtered = filters.filter((filter): filter is string => Boolean(filter && filter.length > 0));
  return filtered.length > 0 ? filtered.join(" ") : undefined;
};

const getImageLayerStyle = (layer: ImageLayerV1): CSSProperties => {
  const objectFit =
    layer.style?.objectFit ?? (layer.fit === "fill" ? "fill" : layer.fit === "contain" ? "contain" : "cover");
  if (objectFit === "pan-horizontal") {
    return {
      height: "100%",
      width: "auto",
      maxWidth: "none",
      objectFit: "cover",
    };
  }

  const usesNaturalSize = objectFit === "none" || objectFit === "scale-down";

  return {
    width: layer.style?.width ?? (usesNaturalSize ? "auto" : "100%"),
    height: layer.style?.height ?? (usesNaturalSize ? "auto" : "100%"),
    maxWidth: objectFit === "scale-down" ? "100%" : undefined,
    maxHeight: objectFit === "scale-down" ? "100%" : undefined,
    objectFit,
    objectPosition: layer.style?.objectPosition,
    border: layer.style?.border,
    borderRadius: layer.style?.borderRadius,
    boxShadow: layer.style?.boxShadow,
    backgroundColor: layer.style?.backgroundColor,
  };
};

const getVideoLayerStyle = (layer: VideoLayerV1): CSSProperties => {
  return {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    filter: layer.style?.filter,
  };
};

const toRenderableAssetPath = (assetPath: string): string => {
  if (assetPath.startsWith("static:")) {
    return staticFile(assetPath.slice("static:".length));
  }

  return assetPath;
};

type EngineProps = {
  project: RenderProjectV1;
};

type LayerRendererProps = {
  layer: LayerV1;
  from: number;
};

const renderTextContent = (layer: TextLayerV1, content: string) => {
  if (!layer.accentPhrase || !layer.accentColor) {
    return content;
  }

  const matchIndex = content.toLocaleLowerCase().indexOf(layer.accentPhrase.toLocaleLowerCase());
  if (matchIndex < 0) {
    return content;
  }

  const before = content.slice(0, matchIndex);
  const accent = content.slice(matchIndex, matchIndex + layer.accentPhrase.length);
  const after = content.slice(matchIndex + layer.accentPhrase.length);

  return (
    <>
      {before}
      <span style={{ color: layer.accentColor }}>{accent}</span>
      {after}
    </>
  );
};

const LayerRenderer = ({ layer, from }: LayerRendererProps) => {
  const { style: effectStyle, overlays, textContent } = useLayerEffects(layer, from);

  if (layer.type === "group") {
    const sortedChildren = [...layer.children].sort((a, b) => a.zIndex - b.zIndex);
    return (
      <AbsoluteFill
        style={{
          position: "absolute",
          inset: 0,
          overflow: layer.clip ? "hidden" : "visible",
          zIndex: layer.zIndex,
          transform: effectStyle.transform,
          transformOrigin: "center center",
          opacity: effectStyle.opacity,
        }}
      >
        {sortedChildren.map((child) => (
          <LayerRenderer key={child.id} layer={child} from={from} />
        ))}
        {overlays.map((overlay) => <div key={overlay.id} style={overlay.style} />)}
      </AbsoluteFill>
    );
  }

  if (layer.type === "image") {
    const imageStyle = getImageLayerStyle(layer);
    const positionedImageStyle: CSSProperties | undefined = layer.position
      ? {
          position: "absolute",
          left: layer.position.x,
          top: layer.position.y,
          width: layer.style?.width,
          height: layer.style?.height,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: layer.zIndex,
          transform: combineTransforms("translate(-50%, -50%)", effectStyle.transform),
          opacity: effectStyle.opacity,
          transformOrigin: effectStyle.transformOrigin,
        }
      : undefined;

    return (
      <AbsoluteFill
        style={{ position: "absolute", inset: 0, overflow: "hidden", zIndex: layer.zIndex }}
      >
        <div
          style={
            positionedImageStyle ?? {
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: layer.zIndex,
              transform: effectStyle.transform,
              opacity: effectStyle.opacity,
              transformOrigin: effectStyle.transformOrigin,
            }
          }
        >
          <Img
            src={toRenderableAssetPath(layer.assetId)}
            alt={layer.name}
            style={{
              ...imageStyle,
              filter: combineFilters(layer.style?.filter, effectStyle.filter),
            }}
          />
          {overlays.map((overlay) => (
            <div key={overlay.id} style={overlay.style} />
          ))}
        </div>
      </AbsoluteFill>
    );
  }

  if (layer.type === "video") {
    return (
      <AbsoluteFill
        style={{ position: "absolute", inset: 0, overflow: "hidden", zIndex: layer.zIndex }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: layer.zIndex,
            transform: effectStyle.transform,
            opacity: effectStyle.opacity,
            transformOrigin: effectStyle.transformOrigin,
          }}
        >
          <OffthreadVideo
            src={toRenderableAssetPath(layer.assetId)}
            muted
            style={{
              ...getVideoLayerStyle(layer),
              filter: combineFilters(layer.style?.filter, effectStyle.filter),
            }}
          />
          {overlays.map((overlay) => (
            <div key={overlay.id} style={overlay.style} />
          ))}
        </div>
      </AbsoluteFill>
    );
  }

  if (layer.type === "text") {
    const textStyle = getTextLayerStyle(layer);
    const shouldCenterText = textStyle.textAlign === "center";
    const visibleText = textContent ?? layer.content;

    return (
      <AbsoluteFill
        style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: layer.zIndex }}
      >
        <div
          style={{
            ...textStyle,
            position: "absolute",
            display: shouldCenterText ? "flex" : "inline-block",
            flexDirection: shouldCenterText ? "column" : undefined,
            justifyContent: shouldCenterText ? "center" : undefined,
            alignItems: shouldCenterText ? "center" : undefined,
            zIndex: layer.zIndex,
            transform: combineTransforms(textStyle.transform, effectStyle.transform),
            filter: combineFilters(layer.style?.filter, effectStyle.filter),
            opacity: effectStyle.opacity,
            transformOrigin: effectStyle.transformOrigin ?? "center center",
          }}
        >
          <span style={{ display: "inline-block", position: "relative" }}>
            {renderTextContent(layer, visibleText)}
          </span>
          {overlays.map((overlay) => (
            <div key={overlay.id} style={overlay.style} />
          ))}
        </div>
      </AbsoluteFill>
    );
  }

  return null;
};

export const Engine = ({ project }: EngineProps) => {
  const sortedLayers = [...project.layers].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <AbsoluteFill style={{ backgroundColor: "black", overflow: "hidden" }}>
      {sortedLayers.map((layer) => {
        const { from, durationInFrames } = assertAbsoluteTiming(layer, project.fps);

        return (
          <Sequence key={layer.id} from={from} durationInFrames={durationInFrames}>
            <LayerRenderer layer={layer} from={from} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
