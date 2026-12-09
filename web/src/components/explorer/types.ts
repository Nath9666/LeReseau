export interface GraphStudent {
  id: string;
  firstName: string;
  lastName: string;
  promo: string;
  color: string;
  familyId: string;
}

export interface GraphLink {
  source: string;
  target: string;
}

export interface LegendFamily {
  id: string;
  name: string;
  color: string;
  size: number;
}
