export type Cafe = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  distanceM: number;
  tags: Record<string, string>;
  work: WorkScore;
};

export type WorkScore = {
  /** 0-100 arası "laptopla çalışmaya uygunluk" puanı */
  score: number;
  wifi: 'yes' | 'no' | 'unknown';
  outlets: 'yes' | 'no' | 'unknown';
  reasons: string[];
};
