export type Source = { label: string; url: string };
export type Media = {
  id: string;
  mime: string;
  caption: string;
  rights: string;
};
export type RecordItem = {
  id: string;
  kind: string;
  title: string;
  titleYo: string;
  body: string;
  bodyYo: string;
  sources: Source[];
  verification: string;
  state: string;
  quarter: string;
  life: string;
  profession: string;
  period: string;
  media: Media[];
  royal?: boolean;
  diaspora?: boolean;
  stateNote?: string;
  eventDate?: string;
  latitude?: number;
  longitude?: number;
};
