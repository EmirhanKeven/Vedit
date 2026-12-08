import type { InputProjectV1 } from "@vedit/contracts";

export const findLayerById = (project: InputProjectV1, layerId: string) => {
  return project.layers.find((layer) => layer.id === layerId);
};

export const findMarkerById = (project: InputProjectV1, markerId: string) => {
  return project.markers.find((marker) => marker.id === markerId);
};
