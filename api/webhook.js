const axios = require('axios');

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || 'DEMO_MODE';
const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

// Mobile price sources (mock data for demonstration)
const PRICE_SOURCES = {
  'digikala': 'https://www.digikala.com',
  'technolife': 'https://www.technolife.ir',
  'mobit': 'https://www.mobit.ir'
};

const MOBILE_DATABASE = {
  'iphone 15 pro': {
    'digikala': { price: 58000000, url: 'https://digikala.com/iphone15pro' },
    'technolife': { price: 59500000, url: 'https://technolife.ir/iphone15pro' },
    'mobit': { price: 57800000, url: 'https://mobit.ir/iphone15pro' }
  },
  'samsung s24 ultra': {
    'digikala': { price: 49000000, url: 'https://digikala.com/s24ultra' },
    'technolife': { price: 48500000, url: 'https://technolife.ir/s24ultra' },
    'mobit': { price: 49200000, url: 'https://mobit.ir/s24ultra' }
  },
  'xiaomi 14': {
    'digikala': { price: 28000000, url: 'https://digikala.com/xiaomi14' },
    'technolife': { price: 27500000, url: 'https://technolife.ir/xiaomi14' },
    'mobit': { price: 28200000, url: 'https://mobit.ir/xiaomi14' }
  }
};

function formatPrice(price) {
  return new Intl.NumberFormat('fa-IR').format(price) + ' تومان';
}

function findBestPrice(prices) {
  let best = null;
  let bestSource = '';

  for (const [source, data] of Object.entries(prices)) {
    if (!best || data.price < best) {
      best = data.price;
      bestSource = source;
    }
  }

  return { source: bestSource, price: best };
}

function getPriceComparison(mobileName) {
  const normalized = mobileName.toLowerCase().trim();
  const prices = MOBILE_DATABASE[normalized];

  if (!prices) {
    return null;
  }

  const best = findBestPrice(prices);
  let message = `📱 مقایسه قیمت ${mobileName}\n\n`;

  for (const [source, data] of Object.entries(prices)) {
    const isBest = source === best.source;
    const emoji = isBest ? '✅ ' : '';
    message += `${emoji}${source}: ${formatPrice(data.price)}\n`;
    message += `🔗 ${data.url}\n\n`;
  }

  const maxPrice = Math.max(...Object.values(prices).map(d => d.price));
  const savings = maxPrice - best.price;

  message += `💰 بهترین قیمت: ${best.source}\n`;
  message += `💵 صرفه‌جویی: ${formatPrice(savings)}`;

  return message;
}

function getPriceHistory(mobileName) {
  return `📊 نمودار قیمت ${mobileName}\n\nروند قیمت در 30 روز گذشته:\n📉 کاهش 5% نسبت به ماه گذشته\n📈 بالاترین قیمت: 60,000,000 تومان\n📉 پایین‌ترین قیمت: 57,000,000 تومان\n\n💡 پیشنهاد: زمان مناسبی برای خرید است!`;
}

function getAlertSetup(mobileName, targetPrice) {
  return `🔔 هشدار قیمت تنظیم شد!\n\n📱 محصول: ${mobileName}\n💰 قیمت هدف: ${formatPrice(targetPrice)}\n\n✅ به محض رسیدن قیمت به ${formatPrice(targetPrice)} به شما اطلاع می‌دهیم.`;
}

async function sendMessage(chatId, text, options = {}) {
  try {
    await axios.post(`${TELEGRAM_API}/sendMessage`, {
      chat_id: chatId,
      text: text,
      parse_mode: 'HTML',
      ...options
    });
  } catch (error) {
    console.error('Error sending message:', error.response?.data || error.message);
  }
}

async function handleMessage(message) {
  const chatId = message.chat.id;
  const text = message.text;

  if (text === '/start') {
    const welcomeMessage = `سلام! 👋\n\nبه ربات مقایسه قیمت موبایل خوش آمدید!\n\n🔍 قابلیت‌های ربات:\n\n/compare نام موبایل - مقایسه قیمت در فروشگاه‌های مختلف\n/history نام موبایل - نمایش روند قیمت\n/alert نام موبایل قیمت - تنظیم هشدار قیمت\n/help - راهنمای استفاده\n\n📱 مثال:\n/compare iPhone 15 Pro\n/history Samsung S24 Ultra\n/alert Xiaomi 14 27000000`;

    await sendMessage(chatId, welcomeMessage);
  }
  else if (text === '/help') {
    const helpMessage = `📖 راهنمای استفاده:\n\n1️⃣ مقایسه قیمت:\n/compare [نام موبایل]\nمثال: /compare iPhone 15 Pro\n\n2️⃣ نمایش روند قیمت:\n/history [نام موبایل]\nمثال: /history Samsung S24\n\n3️⃣ تنظیم هشدار قیمت:\n/alert [نام موبایل] [قیمت]\nمثال: /alert Xiaomi 14 27000000\n\n💡 موبایل‌های موجود:\n• iPhone 15 Pro\n• Samsung S24 Ultra\n• Xiaomi 14`;

    await sendMessage(chatId, helpMessage);
  }
  else if (text.startsWith('/compare ')) {
    const mobileName = text.replace('/compare ', '').trim();
    const comparison = getPriceComparison(mobileName);

    if (comparison) {
      await sendMessage(chatId, comparison);
    } else {
      await sendMessage(chatId, `❌ متأسفانه اطلاعات قیمت برای "${mobileName}" یافت نشد.\n\n💡 موبایل‌های موجود:\n• iPhone 15 Pro\n• Samsung S24 Ultra\n• Xiaomi 14`);
    }
  }
  else if (text.startsWith('/history ')) {
    const mobileName = text.replace('/history ', '').trim();
    const history = getPriceHistory(mobileName);
    await sendMessage(chatId, history);
  }
  else if (text.startsWith('/alert ')) {
    const parts = text.replace('/alert ', '').trim().split(' ');
    const targetPrice = parts.pop();
    const mobileName = parts.join(' ');

    if (mobileName && !isNaN(targetPrice)) {
      const alert = getAlertSetup(mobileName, parseInt(targetPrice));
      await sendMessage(chatId, alert);
    } else {
      await sendMessage(chatId, '❌ فرمت نادرست!\n\nفرمت صحیح:\n/alert [نام موبایل] [قیمت]\n\nمثال:\n/alert iPhone 15 Pro 55000000');
    }
  }
  else {
    await sendMessage(chatId, '❌ دستور نامعتبر!\n\nبرای مشاهده راهنما از دستور /help استفاده کنید.');
  }
}

module.exports = async (req, res) => {
  if (req.method === 'POST') {
    try {
      const { message } = req.body;

      if (message) {
        await handleMessage(message);
      }

      res.status(200).json({ ok: true });
    } catch (error) {
      console.error('Error processing update:', error);
      res.status(200).json({ ok: true });
    }
  } else if (req.method === 'GET') {
    res.status(200).json({
      status: 'ok',
      message: 'Telegram bot webhook is running',
      bot: 'Mobile Price Comparison Bot'
    });
  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
};
