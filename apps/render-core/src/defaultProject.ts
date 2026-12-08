import { RenderProjectV1Schema, type RenderProjectV1 } from "@vedit/contracts";

export const createDummyProject = (projectId: string): RenderProjectV1 =>
  RenderProjectV1Schema.parse({
    id: projectId,
    resolution: {
      width: 1080,
      height: 1920,
    },
    fps: 30,
    beatMap: {
      bpm: 120,
      beatsSec: [0.0, 0.5, 1.0, 1.5, 2.0, 2.5],
    },
    layers: [
      {
        id: "music-bed-layer",
        name: "Music Bed",
        type: "audio",
        start: {
          type: "absolute",
          sec: 0,
        },
        end: {
          type: "absolute",
          sec: 5,
        },
        effects: [],
        zIndex: 0,
        assetId: "music-track.mp3",
        volume: 1,
        ducking: false,
      },
      {
        id: "default-image-layer",
        name: "Default Image",
        type: "image",
        start: {
          type: "absolute",
          sec: 1,
        },
        end: {
          type: "absolute",
          sec: 2,
        },
        effects: [
          {
            id: "image-zoom-effect",
            type: "zoom",
            start: {
              type: "absolute",
              sec: 1,
            },
            end: {
              type: "absolute",
              sec: 2,
            },
            easing: "easeInOut",
            from: 1,
            to: 1.5,
          },
        ],
        zIndex: 1,
        assetId: "https://picsum.photos/1080/1920",
        fit: "cover",
      },
      {
        id: "default-text-layer",
        name: "Default Text",
        type: "text",
        start: {
          type: "absolute",
          sec: 2.5,
        },
        end: {
          type: "absolute",
          sec: 5,
        },
        effects: [
          {
            id: "text-shake-effect",
            type: "shake",
            start: {
              type: "absolute",
              sec: 2.5,
            },
            end: {
              type: "absolute",
              sec: 5,
            },
            easing: "easeInOut",
            amount: 10,
            frequency: 18,
          },
          {
            id: "text-flash-effect",
            type: "flash",
            start: {
              type: "absolute",
              sec: 2.5,
            },
            end: {
              type: "absolute",
              sec: 2.7,
            },
            easing: "easeOut",
            color: "#FFFFFF",
            intensity: 1,
          },
        ],
        zIndex: 2,
        content: "Hello Vedit",
        fontFamily: "Arial",
        fontSize: 96,
        color: "#FFFFFF",
        textAlign: "center",
        position: {
          x: 540,
          y: 960,
        },
      },
    ],
  });

export const defaultProject = createDummyProject("vedit-default-project");

export const getProjectDurationInFrames = (project: RenderProjectV1): number => {
  const maxEndSec = project.layers.reduce((currentMax, layer) => {
    if (layer.end.type !== "absolute") {
      throw new Error(
        `Layer "${layer.id}" uses "${layer.end.type}" end timing. Project timing must be resolved before duration is calculated.`,
      );
    }

    return Math.max(currentMax, layer.end.sec);
  }, 0);

  return Math.max(1, Math.ceil(maxEndSec * project.fps));
};
