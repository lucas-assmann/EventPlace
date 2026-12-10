import type { UserDTO } from "./user-interface";

export const AgeRating = {
  EVERYONE: 'EVERYONE',
  ADULT: 'ADULT',
} as const;

export type AgeRating = typeof AgeRating[keyof typeof AgeRating];

export interface Localization {
  id: string;
  eventId: string;
  state: string;
  city: string;
  street: string;
  neighborhood: string;
  number: string;
  complement?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketType {
  id: string;
  name: string;
  quantity: number;
  price: string;
  createdAt: string;
  eventId: string;
}

export interface EventDTO {
  id: string;
  title: string;
  description: string;
  banner?: string;
  date: string;
  appropriate_age: AgeRating;
  max_person_quantity: number;
  status: "WILL_HAPPEN" | "ONGOING" | "FINISHED";
  endAt: string;
  hasSales?: boolean;
  createdAt: string;
  updatedAt: string;
  cep: string;
  userId: string;
  localization: Localization[];
  ticketType: TicketType[];
  user: UserDTO;
  artists?: EventArtistDTO[]
  cellphone: string;
  totalCheckins?: number;
}

export interface EventArtistDTO {
  id: string
  artist: {
    id: string
    name: string
    username: string
    avatar?: string | null
  }
}