export const CHECKED_ON = '2026-12-05';
const portal = 'https://www.india.gov.in/directory/helpline';
export const categories = { police:['पुलिस','Police'], ambulance:['एम्बुलेंस','Ambulance'], fire:['अग्निशमन','Fire'], women:['महिला सहायता','Women assistance'], child:['बाल सहायता','Child assistance'], disaster:['आपदा सहायता','Disaster assistance'], hospital:['अस्पताल','Hospitals'], other:['अन्य','Other'] } as const;
export const HELPLINES = {
 emergency:{number:'112',labelKey:'emergency.national',sourceUrl:'https://www.mha.gov.in/emergency-response-support-system-erss'},
 cyberFraud:{number:'1930',labelKey:'emergency.cyber',sourceUrl:portal},
 police:{number:'100',labelKey:'emergency.police',sourceUrl:portal},
 ambulance:{number:'102',labelKey:'emergency.ambulance',sourceUrl:portal},
 fire:{number:'101',labelKey:'emergency.fire',sourceUrl:portal},
 women:{number:'181',labelKey:'emergency.women',sourceUrl:'https://www.wcd.gov.in/women/help'},
 child:{number:'1098',labelKey:'emergency.child',sourceUrl:portal},
 disaster:{number:'1070',labelKey:'emergency.disaster',sourceUrl:portal},
} as const;
export const CYBERCRIME_PORTAL = 'https://www.cybercrime.gov.in';
export const telHref = (phone:string) => `tel:${phone.replace(/[^0-9+]/g,'')}`;
