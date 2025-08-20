import React, { createContext, useContext, useState, useEffect } from 'react';

export interface Language {
  code: string;
  name: string;
  nativeName: string;
}

export const languages: Language[] = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "es", name: "Spanish", nativeName: "Español" },
  { code: "fr", name: "French", nativeName: "Français" },
  { code: "de", name: "German", nativeName: "Deutsch" },
  { code: "it", name: "Italian", nativeName: "Italiano" },
  { code: "pt", name: "Portuguese", nativeName: "Português" },
  { code: "ru", name: "Russian", nativeName: "Русский" },
  { code: "zh", name: "Chinese", nativeName: "中文" },
  { code: "ja", name: "Japanese", nativeName: "日本語" },
  { code: "ko", name: "Korean", nativeName: "한국어" },
  { code: "ar", name: "Arabic", nativeName: "العربية" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা" },
  { code: "ur", name: "Urdu", nativeName: "اردو" },
  { code: "id", name: "Indonesian", nativeName: "Bahasa Indonesia" },
  { code: "ms", name: "Malay", nativeName: "Bahasa Melayu" },
  { code: "th", name: "Thai", nativeName: "ไทย" },
  { code: "vi", name: "Vietnamese", nativeName: "Tiếng Việt" },
  { code: "tl", name: "Filipino", nativeName: "Filipino" },
  { code: "sw", name: "Swahili", nativeName: "Kiswahili" },
  { code: "tr", name: "Turkish", nativeName: "Türkçe" },
  { code: "pl", name: "Polish", nativeName: "Polski" },
  { code: "nl", name: "Dutch", nativeName: "Nederlands" },
  { code: "sv", name: "Swedish", nativeName: "Svenska" },
  { code: "no", name: "Norwegian", nativeName: "Norsk" },
  { code: "da", name: "Danish", nativeName: "Dansk" },
  { code: "fi", name: "Finnish", nativeName: "Suomi" },
  { code: "is", name: "Icelandic", nativeName: "Íslenska" },
  { code: "cs", name: "Czech", nativeName: "Čeština" },
  { code: "sk", name: "Slovak", nativeName: "Slovenčina" },
  { code: "hu", name: "Hungarian", nativeName: "Magyar" },
  { code: "ro", name: "Romanian", nativeName: "Română" },
  { code: "bg", name: "Bulgarian", nativeName: "Български" },
  { code: "hr", name: "Croatian", nativeName: "Hrvatski" },
  { code: "sr", name: "Serbian", nativeName: "Српски" },
  { code: "sl", name: "Slovenian", nativeName: "Slovenščina" },
  { code: "et", name: "Estonian", nativeName: "Eesti" },
  { code: "lv", name: "Latvian", nativeName: "Latviešu" },
  { code: "lt", name: "Lithuanian", nativeName: "Lietuvių" },
  { code: "el", name: "Greek", nativeName: "Ελληνικά" },
  { code: "he", name: "Hebrew", nativeName: "עברית" },
  { code: "fa", name: "Persian", nativeName: "فارسی" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు" },
  { code: "ml", name: "Malayalam", nativeName: "മലയാളം" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ" },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી" },
  { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ" },
  { code: "mr", name: "Marathi", nativeName: "मराठी" },
  { code: "ne", name: "Nepali", nativeName: "नेपाली" },
  { code: "si", name: "Sinhala", nativeName: "සිංහල" },
  { code: "my", name: "Myanmar", nativeName: "မြန်မာ" },
  { code: "km", name: "Khmer", nativeName: "ខ្មែរ" },
  { code: "lo", name: "Lao", nativeName: "ລາວ" },
  { code: "ka", name: "Georgian", nativeName: "ქართული" },
  { code: "hy", name: "Armenian", nativeName: "Հայերեն" },
  { code: "az", name: "Azerbaijani", nativeName: "Azərbaycan" },
  { code: "kk", name: "Kazakh", nativeName: "Қазақша" },
  { code: "ky", name: "Kyrgyz", nativeName: "Кыргызча" },
  { code: "uz", name: "Uzbek", nativeName: "O'zbekcha" },
  { code: "tk", name: "Turkmen", nativeName: "Türkmençe" },
  { code: "tg", name: "Tajik", nativeName: "Тоҷикӣ" },
  { code: "mn", name: "Mongolian", nativeName: "Монгол" },
  { code: "am", name: "Amharic", nativeName: "አማርኛ" },
  { code: "yo", name: "Yoruba", nativeName: "Yorùbá" },
  { code: "ig", name: "Igbo", nativeName: "Igbo" },
  { code: "ha", name: "Hausa", nativeName: "Hausa" },
  { code: "zu", name: "Zulu", nativeName: "isiZulu" },
  { code: "xh", name: "Xhosa", nativeName: "isiXhosa" },
  { code: "af", name: "Afrikaans", nativeName: "Afrikaans" },
];

interface LanguageContextType {
  currentLanguage: Language;
  changeLanguage: (language: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

interface LanguageProviderProps {
  children: React.ReactNode;
}

// Basic translations - can be expanded
const translations: Record<string, Record<string, string>> = {
  en: {
    'app.title': 'Eco App',
    'onboarding.calculate': 'Calculate your footprint',
    'onboarding.member': 'Already a member?',
    'onboarding.login': 'Log in',
    'onboarding.congratulations': '🎉 Congratulations! 🎉',
    'onboarding.low_footprint': 'You have a low carbon footprint!',
    'onboarding.low_description': "You're doing great for the environment. Keep up the excellent work!",
    'onboarding.action_time': '⚡ Time for Action! ⚡',
    'onboarding.high_footprint': 'Your footprint is above average',
    'onboarding.high_description': "Don't worry - we'll help you find ways to reduce your impact!",
    'onboarding.good_progress': 'Good Progress!',
    'onboarding.average_footprint': "You're on the right track",
    'onboarding.average_description': "There's room for improvement - let's work together!",
    'onboarding.personal_footprint': 'Your personal carbon footprint:',
    'onboarding.create_account': 'Create your account',
    'navigation.home': 'Home',
    'navigation.climate_gigs': 'Climate Gigs',
    'navigation.projects': 'Projects',
    'navigation.earn_ecoin': 'Earn Ecoin',
    'home.how_it_works': 'How It Works',
    'home.earn_impact': 'Earn while making a positive climate impact',
    'home.mine_coins': 'Mine Coins',
    'home.mine_description': 'Mine coins to unlock $10,000 seed capital',
    'home.active_users': 'Active Users',
    'home.co2_offset': 'Tons CO₂ Offset',
    'home.climate_projects': 'Climate Projects',
    'home.environmental_impact': 'Your Environmental Impact',
    'home.impact_description': 'Every action you take creates real, measurable change for our planet',
    'home.carbon_offset': 'Carbon Offset',
    'home.carbon_description': 'Fund verified carbon reduction projects',
    'home.clean_energy': 'Clean Energy',
    'home.energy_description': 'Support renewable energy infrastructure',
    'home.ecosystem_protection': 'Ecosystem Protection',
    'home.ecosystem_description': 'Help preserve forests and habitats',
    // Language Modal
    'modal.language_title': 'Choose Your Language',
    'modal.search_placeholder': 'Search languages...',
    'modal.no_languages': 'No languages found',
    'modal.skip': 'Skip',
    'modal.continue': 'Continue',
    // Quiz translations
    'quiz.question1': 'How do you primarily travel to work?',
    'quiz.question1.walk': 'I walk or bike',
    'quiz.question1.public': 'Public transportation',
    'quiz.question1.car': 'Personal car (alone)',
    'quiz.question1.carpool': 'Carpool/rideshare',
    'quiz.question1.remote': 'I work from home',
    'quiz.question2': 'How often do you eat meat?',
    'quiz.question2.never': 'Never (vegetarian/vegan)',
    'quiz.question2.rarely': 'Rarely (1-2 times per week)',
    'quiz.question2.sometimes': 'Sometimes (3-4 times per week)',
    'quiz.question2.often': 'Often (5+ times per week)',
    'quiz.question3': 'What best describes your home energy usage?',
    'quiz.question3.renewable': 'Mostly renewable energy',
    'quiz.question3.efficient': 'Energy-efficient appliances',
    'quiz.question3.standard': 'Standard energy usage',
    'quiz.question3.high': 'High energy consumption',
    'quiz.question4': 'How often do you fly for personal travel?',
    'quiz.question4.never': 'Never',
    'quiz.question4.rarely': 'Once every few years',
    'quiz.question4.sometimes': '1-2 times per year',
    'quiz.question4.often': '3+ times per year',
    'quiz.question5': 'How do you typically shop for goods?',
    'quiz.question5.local': 'Buy local and second-hand',
    'quiz.question5.conscious': 'Conscious about packaging',
    'quiz.question5.standard': 'Standard retail shopping',
    'quiz.question5.frequent': 'Frequent online orders',
  },
  es: {
    'app.title': 'Eco App',
    'onboarding.calculate': 'Calcula tu huella',
    'onboarding.member': '¿Ya eres miembro?',
    'onboarding.login': 'Iniciar sesión',
    'onboarding.congratulations': '🎉 ¡Felicitaciones! 🎉',
    'onboarding.low_footprint': '¡Tienes una huella de carbono baja!',
    'onboarding.low_description': 'Lo estás haciendo genial para el medio ambiente. ¡Sigue con el excelente trabajo!',
    'onboarding.action_time': '⚡ ¡Hora de Actuar! ⚡',
    'onboarding.high_footprint': 'Tu huella está por encima del promedio',
    'onboarding.high_description': '¡No te preocupes, te ayudaremos a encontrar formas de reducir tu impacto!',
    'onboarding.good_progress': '¡Buen Progreso!',
    'onboarding.average_footprint': 'Vas por buen camino',
    'onboarding.average_description': 'Hay espacio para mejorar, ¡trabajemos juntos!',
    'onboarding.personal_footprint': 'Tu huella de carbono personal:',
    'onboarding.create_account': 'Crea tu cuenta',
    'navigation.home': 'Inicio',
    'navigation.climate_gigs': 'Trabajos Climáticos',
    'navigation.projects': 'Proyectos',
    'navigation.earn_ecoin': 'Gana Ecoin',
    'home.how_it_works': 'Cómo Funciona',
    'home.earn_impact': 'Gana mientras generas un impacto climático positivo',
    'home.mine_coins': 'Minar Monedas',
    'home.mine_description': 'Mina monedas para desbloquear capital semilla de $10,000',
    'home.active_users': 'Usuarios Activos',
    'home.co2_offset': 'Toneladas CO₂ Compensadas',
    'home.climate_projects': 'Proyectos Climáticos',
    'home.environmental_impact': 'Tu Impacto Ambiental',
    'home.impact_description': 'Cada acción que realizas crea un cambio real y medible para nuestro planeta',
    'home.carbon_offset': 'Compensación de Carbono',
    'home.carbon_description': 'Financia proyectos verificados de reducción de carbono',
    'home.clean_energy': 'Energía Limpia',
    'home.energy_description': 'Apoya la infraestructura de energía renovable',
    'home.ecosystem_protection': 'Protección del Ecosistema',
    'home.ecosystem_description': 'Ayuda a preservar bosques y hábitats',
    // Language Modal
    'modal.language_title': 'Elige Tu Idioma',
    'modal.search_placeholder': 'Buscar idiomas...',
    'modal.no_languages': 'No se encontraron idiomas',
    'modal.skip': 'Saltar',
    'modal.continue': 'Continuar',
    // Quiz translations
    'quiz.question1': '¿Cómo te desplazas principalmente al trabajo?',
    'quiz.question1.walk': 'Camino o voy en bicicleta',
    'quiz.question1.public': 'Transporte público',
    'quiz.question1.car': 'Auto personal (solo)',
    'quiz.question1.carpool': 'Auto compartido',
    'quiz.question1.remote': 'Trabajo desde casa',
    'quiz.question2': '¿Con qué frecuencia comes carne?',
    'quiz.question2.never': 'Nunca (vegetariano/vegano)',
    'quiz.question2.rarely': 'Raramente (1-2 veces por semana)',
    'quiz.question2.sometimes': 'A veces (3-4 veces por semana)',
    'quiz.question2.often': 'Frecuentemente (5+ veces por semana)',
    'quiz.question3': '¿Qué describe mejor el uso de energía en tu hogar?',
    'quiz.question3.renewable': 'Mayormente energía renovable',
    'quiz.question3.efficient': 'Electrodomésticos eficientes',
    'quiz.question3.standard': 'Uso estándar de energía',
    'quiz.question3.high': 'Alto consumo de energía',
    'quiz.question4': '¿Con qué frecuencia viajas en avión por placer?',
    'quiz.question4.never': 'Nunca',
    'quiz.question4.rarely': 'Una vez cada pocos años',
    'quiz.question4.sometimes': '1-2 veces por año',
    'quiz.question4.often': '3+ veces por año',
    'quiz.question5': '¿Cómo sueles comprar productos?',
    'quiz.question5.local': 'Compro local y de segunda mano',
    'quiz.question5.conscious': 'Consciente del empaque',
    'quiz.question5.standard': 'Compras minoristas estándar',
    'quiz.question5.frequent': 'Pedidos online frecuentes',
  },
  fr: {
    'app.title': 'Eco App',
    'onboarding.calculate': 'Calculez votre empreinte',
    'onboarding.member': 'Déjà membre ?',
    'onboarding.login': 'Se connecter',
    'onboarding.congratulations': '🎉 Félicitations ! 🎉',
    'onboarding.low_footprint': 'Vous avez une faible empreinte carbone !',
    'onboarding.low_description': 'Vous faites du bon travail pour l\'environnement. Continuez ce excellent travail !',
    'onboarding.action_time': '⚡ Il est temps d\'agir ! ⚡',
    'onboarding.high_footprint': 'Votre empreinte est au-dessus de la moyenne',
    'onboarding.high_description': 'Ne vous inquiétez pas - nous vous aiderons à trouver des moyens de réduire votre impact !',
    'onboarding.good_progress': 'Bon Progrès !',
    'onboarding.average_footprint': 'Vous êtes sur la bonne voie',
    'onboarding.average_description': 'Il y a place à l\'amélioration - travaillons ensemble !',
    'onboarding.personal_footprint': 'Votre empreinte carbone personnelle :',
    'onboarding.create_account': 'Créez votre compte',
    'navigation.home': 'Accueil',
    'navigation.climate_gigs': 'Missions Climat',
    'navigation.projects': 'Projets',
    'navigation.earn_ecoin': 'Gagner Ecoin',
    'home.how_it_works': 'Comment Ça Marche',
    'home.earn_impact': 'Gagnez tout en ayant un impact climatique positif',
    'home.mine_coins': 'Miner des Pièces',
    'home.mine_description': 'Minez des pièces pour débloquer un capital d\'amorçage de 10 000 $',
    'home.active_users': 'Utilisateurs Actifs',
    'home.co2_offset': 'Tonnes CO₂ Compensées',
    'home.climate_projects': 'Projets Climatiques',
    'home.environmental_impact': 'Votre Impact Environnemental',
    'home.impact_description': 'Chaque action que vous prenez crée un changement réel et mesurable pour notre planète',
    'home.carbon_offset': 'Compensation Carbone',
    'home.carbon_description': 'Financez des projets vérifiés de réduction du carbone',
    'home.clean_energy': 'Énergie Propre',
    'home.energy_description': 'Soutenez l\'infrastructure d\'énergie renouvelable',
    'home.ecosystem_protection': 'Protection de l\'Écosystème',
    'home.ecosystem_description': 'Aidez à préserver les forêts et les habitats',
    // Language Modal
    'modal.language_title': 'Choisissez Votre Langue',
    'modal.search_placeholder': 'Rechercher des langues...',
    'modal.no_languages': 'Aucune langue trouvée',
    'modal.skip': 'Passer',
    'modal.continue': 'Continuer',
    // Quiz translations
    'quiz.question1': 'Comment vous rendez-vous principalement au travail ?',
    'quiz.question1.walk': 'Je marche ou fais du vélo',
    'quiz.question1.public': 'Transport en commun',
    'quiz.question1.car': 'Voiture personnelle (seul)',
    'quiz.question1.carpool': 'Covoiturage',
    'quiz.question1.remote': 'Je travaille de chez moi',
    'quiz.question2': 'À quelle fréquence mangez-vous de la viande ?',
    'quiz.question2.never': 'Jamais (végétarien/végétalien)',
    'quiz.question2.rarely': 'Rarement (1-2 fois par semaine)',
    'quiz.question2.sometimes': 'Parfois (3-4 fois par semaine)',
    'quiz.question2.often': 'Souvent (5+ fois par semaine)',
    'quiz.question3': 'Qu\'est-ce qui décrit le mieux votre consommation d\'énergie domestique ?',
    'quiz.question3.renewable': 'Principalement énergie renouvelable',
    'quiz.question3.efficient': 'Électroménagers efficaces',
    'quiz.question3.standard': 'Consommation d\'énergie standard',
    'quiz.question3.high': 'Forte consommation d\'énergie',
    'quiz.question4': 'À quelle fréquence prenez-vous l\'avion pour voyager ?',
    'quiz.question4.never': 'Jamais',
    'quiz.question4.rarely': 'Une fois tous les quelques années',
    'quiz.question4.sometimes': '1-2 fois par an',
    'quiz.question4.often': '3+ fois par an',
    'quiz.question5': 'Comment faites-vous généralement vos achats ?',
    'quiz.question5.local': 'J\'achète local et d\'occasion',
    'quiz.question5.conscious': 'Conscient de l\'emballage',
    'quiz.question5.standard': 'Achats au détail standard',
    'quiz.question5.frequent': 'Commandes en ligne fréquentes',
  }
};

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState<Language>(languages[0]);

  useEffect(() => {
    // Load saved language from localStorage
    const savedLanguage = localStorage.getItem('selectedLanguage');
    if (savedLanguage) {
      const language = languages.find(lang => lang.code === savedLanguage);
      if (language) {
        setCurrentLanguage(language);
      }
    }
  }, []);

  const changeLanguage = (language: Language) => {
    setCurrentLanguage(language);
    localStorage.setItem('selectedLanguage', language.code);
  };

  const t = (key: string): string => {
    return translations[currentLanguage.code]?.[key] || translations.en[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ currentLanguage, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};