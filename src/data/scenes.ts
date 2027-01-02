export const scenes = {
  inicio: 'Inicio',
  'sobre-mi': 'Sobre mí',
  formacion: 'Formación',
  experiencia: 'Experiencia',
  competiciones: 'Competiciones',
  blog: 'Blog',
  contacto: 'Contacto',
} as const;

export const englishScenes: Record<keyof typeof scenes,string> = {
  inicio: 'Home',
  'sobre-mi': 'About me',
  formacion: 'Education',
  experiencia: 'Experience',
  competiciones: 'Competitions',
  blog: 'Blog',
  contacto: 'Contact',
};
