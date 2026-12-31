import type { ReactNode } from "react";

import { ImageCarouselRenderer } from "@/features/portfolio/components/viewer/ImageCarouselRenderer";
import { YouTubeEmbedRenderer } from "@/features/portfolio/components/viewer/YouTubeEmbedRenderer";
import type { MediaItemRead, MediaItemType, SupportedLang } from "@/features/portfolio/types";

export interface MediaRendererProps {
  items: MediaItemRead[];
  projectTitle: string;
  lang: SupportedLang;
}

export interface MediaViewerSpec {
  type: MediaItemType;
  tabLabel: string;
  headerTag: string;
  render: (props: MediaRendererProps) => ReactNode;
}

// Open/Closed registry: add new media types here without modifying ProjectMediaViewer.
export const MEDIA_VIEWER_REGISTRY: readonly MediaViewerSpec[] = [
  {
    type: "youtube",
    tabLabel: "VIDEO",
    headerTag: "MEDIA // VIDEO_DEMO",
    render: (props) => <YouTubeEmbedRenderer {...props} />,
  },
  {
    type: "image",
    tabLabel: "GALERÍA",
    headerTag: "MEDIA // GALERÍA",
    render: (props) => <ImageCarouselRenderer {...props} />,
  },
];
