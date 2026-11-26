import type { HeatmapLayerConfig } from '../core/analytics.js';
import type { BBox, ClusterNode, LatLng } from '../core/types.js';

export interface MapViewportState {
  readonly center: LatLng;
  readonly zoom: number;
  readonly bbox?: BBox;
}

export interface MapLibreStyleConfig {
  readonly styleUrl: string;
  readonly pmtilesUrl?: string;
  readonly attribution: string;
}

export interface MapProviderPort {
  readonly providerId: string;
  mount(container: HTMLElement, initial: MapViewportState): void;
  setNodes(nodes: readonly ClusterNode[], selectedId?: string): void;
  setHeatmap(layer: HeatmapLayerConfig | null): void;
  flyTo(center: LatLng, zoom?: number): void;
  onSelectNode(handler: (node: ClusterNode) => void): () => void;
  unmount(): void;
}

export class FakeMapProvider implements MapProviderPort {
  public readonly providerId = 'fake-map-provider';
  public mountedContainer: HTMLElement | null = null;
  public viewport: MapViewportState | null = null;
  public nodes: readonly ClusterNode[] = [];
  public selectedId: string | undefined;
  public heatmap: HeatmapLayerConfig | null = null;
  private listeners = new Set<(node: ClusterNode) => void>();

  public mount(container: HTMLElement, initial: MapViewportState): void {
    this.mountedContainer = container;
    this.viewport = initial;
  }

  public setNodes(nodes: readonly ClusterNode[], selectedId?: string): void {
    this.nodes = nodes;
    this.selectedId = selectedId;
  }

  public setHeatmap(layer: HeatmapLayerConfig | null): void {
    this.heatmap = layer;
  }

  public flyTo(center: LatLng, zoom?: number): void {
    this.viewport = {
      center,
      zoom: zoom ?? this.viewport?.zoom ?? 13,
      bbox: this.viewport?.bbox,
    };
  }

  public onSelectNode(handler: (node: ClusterNode) => void): () => void {
    this.listeners.add(handler);
    return () => {
      this.listeners.delete(handler);
    };
  }

  public simulateSelect(node: ClusterNode): void {
    for (const fn of this.listeners) {
      fn(node);
    }
  }

  public unmount(): void {
    this.mountedContainer = null;
    this.listeners.clear();
  }
}
