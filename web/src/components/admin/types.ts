export interface AdminStudent {
  id: string;
  firstName: string;
  lastName: string;
  promo: string;
  color: string;
  parrains: number;
  filleuls: number;
}

export interface AdminRelation {
  id: string;
  parrainId: string;
  filleulId: string;
}
