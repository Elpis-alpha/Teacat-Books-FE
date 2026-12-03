/**
 * Opens a centred popup window (used by the buy dialog's Helio hand-off).
 * Everything else that used to live here was unused and has been removed.
 */
export const openWithGet = (
  url: string,
  windowFeatures?: {
    width?: number;
    height?: number;
    top?: number;
    left?: number;
    additionalFeatures?: string;
  }
): Window | null => {
  try {
    const width = windowFeatures?.width ?? 600;
    const height = windowFeatures?.height ?? 600;
    const top =
      windowFeatures?.top ?? Math.max(0, (window.screen.height - height) / 2);
    const left =
      windowFeatures?.left ?? Math.max(0, (window.screen.width - width) / 2);

    const features = [
      `width=${width}`,
      `height=${height}`,
      `top=${top}`,
      `left=${left}`,
      windowFeatures?.additionalFeatures ?? "popup=yes",
    ].join(",");

    const newWindow = window.open(url, "_blank", features);
    if (!newWindow) {
      return null;
    }

    return newWindow;
  } catch (error) {
    console.error(error);
    return null;
  }
};
