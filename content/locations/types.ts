export type CityServiceContent = {
  /** Hero lede. Two sentences, specific to this city and service. */
  intro: string;
  /** Heading for the local section. */
  localHeading: string;
  /** Three local points. Labels end with a colon. */
  local: { label: string; text: string }[];
  /** City-specific questions, added to the shared service questions. */
  faq: { q: string; a: string }[];
};
