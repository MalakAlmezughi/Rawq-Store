export const PRICING_CONFIG = {
currency: 'د.ل',
addonPrice: 10,
depositRateStandard: 0.5,
products: {
graduation_mug: {
    id: 'graduation_mug',
    name: 'كوب التخرج',
    basePrice: 100,
    hasColor: true,
    hasGraduationDesign: true,
    maxAddonsPerItem: 3
},
wedding_mugs: {
    id: 'wedding_mugs',
    name: 'طقم أكواب العرسان',
    basePrice: 200,
    hasColor: true,
    sharedColorForPair: true,
    mugsCount: 2,
    maxAddonsPerItem: 3
},
wedding_set: {
    id: 'wedding_set',
    name: 'طقم العرسان (كوبان + صحن)',
    basePrice: 345, // 200 كوبين + 145 صحن
    hasColor: false,
    fixedColor: 'default',
    mugsCount: 2,
    hasPlate: true,
    maxAddonsPerItem: 3
},
engraved_plate: {
    id: 'engraved_plate',
    name: 'صحن منقوش',
    basePrice: 145,
    hasColor: false,
    hasPlate: true,
    maxAddonsPerItem: 0
},
name_mug: {
    id: 'name_mug',
    name: 'كوب باسم أو عبارة',
    basePrice: 100,
    hasColor: true,
    maxAddonsPerItem: 3
},
logo_mug: {
    id: 'logo_mug',
    name: 'كوب بشعار',
    basePrice: 100,
    hasColor: true,
    hasLogoPicker: true,
    maxAddonsPerItem: 3
}
}
};

export function calculateAddonTotal(mugAddons = {}) {
const keys = ['inner', 'side', 'opposite'];
const activeCount = keys.filter((k) => Boolean(mugAddons[k]?.enabled)).length;
return activeCount * PRICING_CONFIG.addonPrice;
}

export function calculateProductPrice(productKey, state = {}) {
const cfg = PRICING_CONFIG.products[productKey];
if (!cfg) return { unitPrice: 0, addonsTotal: 0, totalPrice: 0, deposit50: 0 };

const qty = Math.max(1, Number(state.quantity || 1));
let addonsTotal = 0;

if (productKey === 'wedding_mugs' || productKey === 'wedding_set') {
addonsTotal =
    calculateAddonTotal(state.mug1?.addons) +
    calculateAddonTotal(state.mug2?.addons);
} else if (cfg.maxAddonsPerItem > 0) {
addonsTotal = calculateAddonTotal(state.addons);
}

const unitPrice = cfg.basePrice + addonsTotal;
const totalPrice = unitPrice * qty;

return {
basePrice: cfg.basePrice,
addonsTotal,
unitPrice,
totalPrice,
deposit50: totalPrice * PRICING_CONFIG.depositRateStandard
};
}
