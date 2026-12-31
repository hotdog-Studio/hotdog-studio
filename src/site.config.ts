import { defineSiteConfig } from './lib/site-config-schema';

export default defineSiteConfig({
  name: 'Thomas Southcott',
  // Used in the JSON-LD and the page metadata.
  jobTitle: 'Software Engineer in Test',
  tagline:
    'Software engineer in test. I design test automation frameworks and ship software of my own.',
  pitch:
    'I have built test automation since 2019: first for ticketing and payment devices on public transport, and now for the UK energy market. I care about software architecture, about detail, and about defining an interface fully before anything is built on it. This site shows the software I build and ship myself, and how each piece is tested.',
  email: 'hello@hotdog.studio',
  links: {
    github: 'https://github.com/thomassouthcott',
    linkedin: 'https://www.linkedin.com/in/thomas-southcott/',
    reelRaffle: 'https://reelraffle.org',
    openMacroBuilder: 'https://omb.hotdog.studio',
    aim: 'https://github.com/hotdog-Studio/aim',
  },
  repository: 'https://github.com/hotdog-Studio/hotdog-studio',
  // The PDF is in public/cv/. No check reads what is in it: see "Placeholders" in the README before you replace it.
  cv: '/cv/thomas-southcott-cv.pdf',
  openToWork: {
    enabled: true,
    message:
      'Open to roles in the UK as a test automation lead, a senior tester or SDET, or a software developer.',
  },
});
