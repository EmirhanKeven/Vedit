import { v4 as uuidv4 } from "uuid";
import {
  InputProjectV1Schema,
  TemplateRequestV1Schema,
  type BeatMapV1,
  type InputProjectV1,
  type TemplateRequestV1,
} from "@vedit/contracts";

const HONORED_FONT_FAMILY = "Times New Roman, serif";
const PLACEHOLDER_IMAGE = "https://picsum.photos/1080/1920";
const WHITE_BACKGROUND_IMAGE =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1080 1920'%3E%3Crect width='1080' height='1920' fill='%23FFFFFF'/%3E%3C/svg%3E";

const createBeatRef = (beatIndex: number): string => {
  return `beat_${Number.isInteger(beatIndex) ? beatIndex.toString() : beatIndex.toString()}`;
};

const createEventTime = (beatIndex: number, offsetSec = 0) => ({
  type: "event" as const,
  ref: createBeatRef(beatIndex),
  offsetSec,
});

const getLoopImages = (images: string[]): [string, string, string] => {
  const fallbackImage = images[0] ?? PLACEHOLDER_IMAGE;

  return [
    images[0] ?? fallbackImage,
    images[1] ?? fallbackImage,
    images[2] ?? fallbackImage,
  ];
};

export function buildHonoredLoopEdit(
  request: TemplateRequestV1,
  beatMap: BeatMapV1,
): InputProjectV1 {
  const validatedRequest = TemplateRequestV1Schema.parse(request);
  const [imageOne, imageTwo, imageThree] = getLoopImages(validatedRequest.assets.userProvidedImages);
  const projectId = uuidv4();
  const characterName = validatedRequest.params.character.toUpperCase();

  return InputProjectV1Schema.parse({
    id: projectId,
    resolution: {
      width: 1080,
      height: 1920,
    },
    fps: 30,
    beatMap,
    layers: [
      {
        id: "honored-loop-background",
        name: "White Background",
        type: "image",
        start: createEventTime(0),
        end: createEventTime(5),
        effects: [],
        zIndex: 0,
        assetId: WHITE_BACKGROUND_IMAGE,
        fit: "fill",
      },
      {
        id: "honored-loop-audio",
        name: "Background Music",
        type: "audio",
        start: {
          type: "absolute",
          sec: 0,
        },
        end: createEventTime(5),
        effects: [],
        zIndex: 0,
        assetId: validatedRequest.assets.music,
        volume: 1,
        ducking: false,
      },
      {
        id: "honored-loop-text-one",
        name: "ONE Title",
        type: "text",
        start: createEventTime(0),
        end: createEventTime(2),
        effects: [],
        zIndex: 1,
        content: "ONE",
        fontFamily: HONORED_FONT_FAMILY,
        fontSize: 280,
        color: "#000000",
        textAlign: "center",
        position: {
          x: 540,
          y: 860,
        },
      },
      {
        id: "honored-loop-image-setup",
        name: "Character Setup Cutout",
        type: "image",
        start: createEventTime(0.5),
        end: createEventTime(2),
        effects: [
          {
            id: "honored-loop-image-setup-pivot",
            type: "pivotRotate",
            start: createEventTime(0.5),
            end: createEventTime(2),
            easing: "easeOut",
            fromAngle: 90,
            toAngle: 0,
            origin: "bottom center",
          },
          {
            id: "honored-loop-image-setup-zoom",
            type: "zoom",
            start: createEventTime(0.5),
            end: createEventTime(2),
            easing: "easeOut",
            from: 0.92,
            to: 1.04,
          },
        ],
        zIndex: 2,
        assetId: imageOne,
        fit: "contain",
      },
      {
        id: "honored-loop-image-drop-1",
        name: "Rapid Cut Image 1",
        type: "image",
        start: createEventTime(2),
        end: createEventTime(2.5),
        effects: [
          {
            id: "honored-loop-image-drop-1-colors",
            type: "colorSwap",
            start: createEventTime(2),
            end: createEventTime(2.5),
            easing: "linear",
            filter: "invert(1) sepia(1) hue-rotate(180deg) saturate(5)",
          },
          {
            id: "honored-loop-image-drop-1-zoom",
            type: "zoom",
            start: createEventTime(2),
            end: createEventTime(2.5),
            easing: "easeOut",
            from: 1,
            to: 1.2,
          },
        ],
        zIndex: 2,
        assetId: imageOne,
        fit: "contain",
      },
      {
        id: "honored-loop-image-drop-2",
        name: "Rapid Cut Image 2",
        type: "image",
        start: createEventTime(2.5),
        end: createEventTime(3),
        effects: [
          {
            id: "honored-loop-image-drop-2-colors",
            type: "colorSwap",
            start: createEventTime(2.5),
            end: createEventTime(3),
            easing: "linear",
            filter: "invert(1) sepia(1) hue-rotate(180deg) saturate(5)",
          },
        ],
        zIndex: 2,
        assetId: imageTwo,
        fit: "contain",
      },
      {
        id: "honored-loop-image-drop-3",
        name: "Rapid Cut Image 3",
        type: "image",
        start: createEventTime(3),
        end: createEventTime(3.5),
        effects: [
          {
            id: "honored-loop-image-drop-3-colors",
            type: "colorSwap",
            start: createEventTime(3),
            end: createEventTime(3.5),
            easing: "linear",
            filter: "invert(1) sepia(1) hue-rotate(180deg) saturate(5)",
          },
        ],
        zIndex: 2,
        assetId: imageThree,
        fit: "contain",
      },
      {
        id: "honored-loop-character-name",
        name: "Character Name",
        type: "text",
        start: createEventTime(2),
        end: createEventTime(3.5),
        effects: [
          {
            id: "honored-loop-character-name-shake",
            type: "shake",
            start: createEventTime(2),
            end: createEventTime(3.5),
            easing: "easeInOut",
            amount: 10,
            frequency: 28,
          },
        ],
        zIndex: 3,
        content: characterName,
        fontFamily: HONORED_FONT_FAMILY,
        fontSize: 96,
        color: validatedRequest.params.themeColor,
        textAlign: "center",
        position: {
          x: 540,
          y: 180,
        },
      },
      {
        id: "honored-loop-the-title",
        name: "The Title",
        type: "text",
        start: createEventTime(3.5),
        end: createEventTime(4),
        effects: [],
        zIndex: 1,
        content: "THE",
        fontFamily: HONORED_FONT_FAMILY,
        fontSize: 250,
        color: "#000000",
        textAlign: "center",
        position: {
          x: 540,
          y: 860,
        },
      },
      {
        id: "honored-loop-honored-title",
        name: "Honored Title",
        type: "text",
        start: createEventTime(4),
        end: createEventTime(5),
        effects: [
          {
            id: "honored-loop-honored-title-flash",
            type: "flash",
            start: createEventTime(4),
            end: createEventTime(4.25),
            easing: "easeOut",
            color: "#FFFFFF",
            intensity: 1,
          },
        ],
        zIndex: 1,
        content: validatedRequest.params.textLines[1] ?? "HONORED",
        fontFamily: HONORED_FONT_FAMILY,
        fontSize: 230,
        color: "#000000",
        textAlign: "center",
        position: {
          x: 540,
          y: 860,
        },
      },
    ],
  });
}
