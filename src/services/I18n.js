import en from '../i18n/en.data.js';
import gu from '../i18n/gu.data.js';
import hi from '../i18n/hi.data.js';
export class I18nService {
    currentLanguage = 'en';
    translations = {
        en,
        gu,
        hi
    };
    static SUPPORTED_LANGUAGES = [
        { code: 'en', label: 'English' },
        { code: 'gu', label: 'ગુજરાતી' },
        { code: 'hi', label: 'हिन्दी' }
    ];
    constructor(initialLang = 'en') {
        this.currentLanguage = initialLang;
    }
    getLanguage() {
        return this.currentLanguage;
    }
    setLanguage(lang) {
        if (this.translations[lang]) {
            this.currentLanguage = lang;
        }
    }
    t(key, params) {
        const dict = this.translations[this.currentLanguage] || this.translations.en;
        let text = dict[key] || this.translations.en[key] || key;
        if (params) {
            for (const [k, v] of Object.entries(params)) {
                text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
            }
        }
        return text;
    }
}
export const i18n = new I18nService();
