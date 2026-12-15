const crypto = require('node:crypto');
const QRCode = require('qrcode');

const PAYMENT_METHODS = [
  {
    code: 'QRIS',
    name: 'QRIS (Semua E-Wallet & Mobile Banking)',
    group: 'QRIS',
    fee_type: 'percent',
    fee_value: 0.7,
    min_amount: 1000,
    description: 'Scan QRIS resmi dari penyedia payment gateway melalui GoPay, OVO, DANA, ShopeePay, BCA, Mandiri, BRI, dan lainnya.'
  },
  {
    code: 'DANA',
    name: 'DANA',
    group: 'Dompet Digital',
    fee_type: 'percent',
    fee_value: 1.5,
    min_amount: 1000,
    description: 'Pembayaran instan melalui aplikasi DANA.'
  },
  {
    code: 'OVO',
    name: 'OVO',
    group: 'Dompet Digital',
    fee_type: 'percent',
    fee_value: 1.5,
    min_amount: 1000,
    description: 'Pembayaran instan melalui aplikasi OVO.'
  },
  {
    code: 'GOPAY',
    name: 'GoPay',
    group: 'Dompet Digital',
    fee_type: 'percent',
    fee_value: 2.0,
    min_amount: 1000,
    description: 'Pembayaran langsung melalui aplikasi Gojek / GoPay.'
  },
  {
    code: 'SHOPEEPAY',
    name: 'ShopeePay',
    group: 'Dompet Digital',
    fee_type: 'percent',
    fee_value: 2.0,
    min_amount: 1000,
    description: 'Pembayaran cepat menggunakan saldo ShopeePay.'
  },
  {
    code: 'BANK_BCA',
    name: 'Transfer Bank BCA (Virtual Account)',
    group: 'Transfer Bank',
    fee_type: 'fixed',
    fee_value: 4000,
    min_amount: 10000,
    description: 'Transfer otomatis via BCA Virtual Account (m-BCA, KlikBCA, ATM BCA).'
  },
  {
    code: 'BANK_BNI',
    name: 'Transfer Bank BNI (Virtual Account)',
    group: 'Transfer Bank',
    fee_type: 'fixed',
    fee_value: 4000,
    min_amount: 10000,
    description: 'Transfer otomatis via BNI Virtual Account (BNI Mobile, ATM BNI).'
  },
  {
    code: 'BANK_BRI',
    name: 'Transfer Bank BRI (Virtual Account)',
    group: 'Transfer Bank',
    fee_type: 'fixed',
    fee_value: 4000,
    min_amount: 10000,
    description: 'Transfer otomatis via BRIVA (BRImo, ATM BRI).'
  },
  {
    code: 'BANK_MANDIRI',
    name: 'Transfer Bank Mandiri (Virtual Account)',
    group: 'Transfer Bank',
    fee_type: 'fixed',
    fee_value: 4000,
    min_amount: 10000,
    description: 'Transfer otomatis via Mandiri Bill Payment / Virtual Account (Livin by Mandiri).'
  }
];

function getGatewayStatus() {
  const preferred = (process.env.PAYMENT_GATEWAY || 'midtrans').toLowerCase();
  const hasMidtrans = Boolean(process.env.MIDTRANS_SERVER_KEY && process.env.MIDTRANS_SERVER_KEY.trim());
  const hasXendit = Boolean(process.env.XENDIT_SECRET_KEY && process.env.XENDIT_SECRET_KEY.trim());
  const isProd = String(process.env.MIDTRANS_IS_PRODUCTION || 'false').toLowerCase() === 'true';

  if (preferred === 'midtrans' && hasMidtrans) {
    return {
      provider: 'midtrans',
      mode: isProd ? 'production' : 'sandbox',
      configured: true,
      label: isProd ? 'Midtrans Produksi' : 'Midtrans Sandbox'
    };
  }
  if (preferred === 'xendit' && hasXendit) {
    return {
      provider: 'xendit',
      mode: 'sandbox',
      configured: true,
      label: 'Xendit Sandbox'
    };
  }
  if (hasMidtrans) {
    return {
      provider: 'midtrans',
      mode: isProd ? 'production' : 'sandbox',
      configured: true,
      label: isProd ? 'Midtrans Produksi' : 'Midtrans Sandbox'
    };
  }
  if (hasXendit) {
    return {
      provider: 'xendit',
      mode: 'sandbox',
      configured: true,
      label: 'Xendit Sandbox'
    };
  }

  return {
    provider: 'demo',
    mode: 'demo',
    configured: false,
    label: 'Mode Demo (Payment Gateway Belum Terhubung)'
  };
}

function calculateAdminFee(methodCode, amount) {
  const method = PAYMENT_METHODS.find((m) => m.code === methodCode);
  if (!method) return 0;
  if (method.fee_type === 'fixed') return method.fee_value;
  return Math.ceil((amount * method.fee_value) / 100);
}

function getDefaultInstructions(methodCode, details = {}) {
  const vaText = details.vaNumber ? `Nomor Virtual Account: ${details.vaNumber}` : 'Gunakan Nomor Virtual Account yang diterbitkan penyedia pembayaran.';
  switch (methodCode) {
    case 'QRIS':
      return [
        'Buka aplikasi e-wallet (GoPay, OVO, DANA, ShopeePay) atau Mobile Banking yang mendukung QRIS.',
        'Pilih menu Scan / Pindai QRIS pada aplikasi Anda.',
        'Pindai kode QRIS resmi yang diterbitkan oleh payment gateway pada halaman ini.',
        'Periksa nama merchant DIPZ.STORE dan pastikan nominal pembayaran sesuai.',
        'Konfirmasi pembayaran dengan PIN. Status transaksi akan diperbarui otomatis melalui webhook payment gateway.'
      ];
    case 'DANA':
      return [
        'Klik tombol lanjutkan ke pembayaran DANA atau buka notifikasi tagihan di aplikasi DANA Anda.',
        'Pastikan total tagihan sudah sesuai dengan pesanan di DIPZ.STORE.',
        'Masukkan PIN DANA untuk menyelesaikan pembayaran.',
        'Setelah pembayaran terverifikasi oleh payment gateway, pesanan akan diproses otomatis.'
      ];
    case 'OVO':
      return [
        'Buka aplikasi OVO pada ponsel Anda dan periksa notifikasi pembayaran masuk.',
        'Pastikan nominal pembayaran dan merchant DIPZ.STORE sudah benar.',
        'Konfirmasi pembayaran sebelum batas waktu berakhir.',
        'Status transaksi akan diperbarui secara otomatis setelah webhook terverifikasi.'
      ];
    case 'GOPAY':
      return [
        'Klik tombol bayar melalui GoPay atau pindai QR GoPay resmi dari payment gateway.',
        'Periksa rincian tagihan pada aplikasi Gojek / GoPay Anda.',
        'Masukkan PIN GoPay untuk menyelesaikan transaksi.',
        'Pesanan akan diproses otomatis setelah pembayaran terkonfirmasi oleh gateway.'
      ];
    case 'SHOPEEPAY':
      return [
        'Klik tombol buka aplikasi Shopee / ShopeePay dari halaman ini.',
        'Periksa rincian nominal tagihan DIPZ.STORE.',
        'Masukkan PIN ShopeePay Anda untuk menyelesaikan transaksi.',
        'Status pembayaran akan otomatis diperbarui melalui webhook resmi.'
      ];
    case 'BANK_BCA':
      return [
        'Buka aplikasi myBCA / BCA Mobile atau ATM BCA.',
        'Pilih menu Transfer > BCA Virtual Account.',
        vaText,
        'Pastikan nama merchant dan total tagihan sesuai, lalu konfirmasi transfer.',
        'Simpan bukti transfer. Status pembayaran diperbarui otomatis melalui webhook gateway.'
      ];
    case 'BANK_BNI':
      return [
        'Buka BNI Mobile Banking atau ATM BNI.',
        'Pilih menu Transfer > Virtual Account Billing.',
        vaText,
        'Periksa nominal tagihan yang muncul lalu masukkan password transaksi.',
        'Status transaksi akan diperbarui otomatis setelah pembayaran terverifikasi.'
      ];
    case 'BANK_BRI':
      return [
        'Buka aplikasi BRImo atau ATM BRI.',
        'Pilih menu Pembayaran > BRIVA.',
        vaText,
        'Periksa rincian pembayaran dan masukkan PIN BRImo Anda.',
        'Status pembayaran akan diperbarui otomatis oleh sistem payment gateway.'
      ];
    case 'BANK_MANDIRI':
      return [
        'Buka aplikasi Livin by Mandiri atau ATM Mandiri.',
        'Pilih menu Bayar > Multipayment / Virtual Account.',
        vaText,
        'Konfirmasi detail tagihan dan selesaikan transaksi dengan PIN Mandiri.',
        'Status pembayaran akan terverifikasi otomatis melalui webhook.'
      ];
    default:
      return [
        'Ikuti instruksi pembayaran dari penyedia payment gateway.',
        'Status transaksi akan diperbarui otomatis setelah pembayaran terverifikasi.'
      ];
  }
}

async function chargeMidtrans(order) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY.trim();
  const isProd = String(process.env.MIDTRANS_IS_PRODUCTION || 'false').toLowerCase() === 'true';
  const baseUrl = isProd ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
  const auth = Buffer.from(`${serverKey}:`).toString('base64');

  const payload = {
    transaction_details: {
      order_id: order.order_code,
      gross_amount: order.total_amount
    },
    customer_details: {
      first_name: order.customer_name || 'Pelanggan DIPZ.STORE',
      email: order.customer_email || 'pelanggan@dipz.store',
      phone: order.customer_phone
    },
    item_details: [
      {
        id: String(order.product_id),
        price: order.total_amount,
        quantity: 1,
        name: `${order.game_name} - ${order.product_name}`.slice(0, 50)
      }
    ]
  };

  if (order.payment_method === 'QRIS') {
    payload.payment_type = 'qris';
    payload.qris = { acquirer: 'gopay' };
  } else if (order.payment_method === 'GOPAY') {
    payload.payment_type = 'gopay';
    payload.gopay = {
      enable_callback: true,
      callback_url: `${process.env.APP_URL || 'http://localhost:3000'}/transaksi/${order.order_code}`
    };
  } else if (order.payment_method === 'SHOPEEPAY') {
    payload.payment_type = 'shopeepay';
    payload.shopeepay = {
      callback_url: `${process.env.APP_URL || 'http://localhost:3000'}/transaksi/${order.order_code}`
    };
  } else if (order.payment_method === 'BANK_BCA') {
    payload.payment_type = 'bank_transfer';
    payload.bank_transfer = { bank: 'bca' };
  } else if (order.payment_method === 'BANK_BNI') {
    payload.payment_type = 'bank_transfer';
    payload.bank_transfer = { bank: 'bni' };
  } else if (order.payment_method === 'BANK_BRI') {
    payload.payment_type = 'bank_transfer';
    payload.bank_transfer = { bank: 'bri' };
  } else if (order.payment_method === 'BANK_MANDIRI') {
    payload.payment_type = 'echannel';
    payload.echannel = {
      bill_info1: 'Pembayaran DIPZ.STORE',
      bill_info2: order.order_code
    };
  } else {
    // DANA / OVO via Midtrans Snap Redirect (supports broader e-wallet channels)
    const snapUrl = isProd
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
    const snapRes = await fetch(snapUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Basic ${auth}`
      },
      body: JSON.stringify(payload)
    });
    const snapData = await snapRes.json();
    if (!snapRes.ok) {
      throw new Error(snapData.error_messages?.join(', ') || 'Gagal membuat transaksi Midtrans Snap.');
    }
    return {
      gateway: isProd ? 'midtrans_production' : 'midtrans_sandbox',
      isDemo: false,
      gatewayTransactionId: snapData.token || order.order_code,
      qrUrl: null,
      qrString: null,
      vaNumber: null,
      redirectUrl: snapData.redirect_url || null,
      instructions: getDefaultInstructions(order.payment_method),
      raw: snapData
    };
  }

  const res = await fetch(`${baseUrl}/v2/charge`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Basic ${auth}`
    },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  if (!res.ok || (data.status_code && !['200', '201'].includes(String(data.status_code)))) {
    throw new Error(data.status_message || 'Gagal menghubungi Midtrans Core API.');
  }

  let qrUrl = null;
  let qrString = data.qr_string || null;
  let redirectUrl = null;
  let vaNumber = null;

  if (Array.isArray(data.actions)) {
    const qrAction = data.actions.find((a) => a.name === 'generate-qr-code' || a.name === 'generate-qr-code-v2');
    const deeplink = data.actions.find((a) => a.name === 'deeplink-redirect');
    if (qrAction) qrUrl = qrAction.url;
    if (deeplink) redirectUrl = deeplink.url;
  }

  if (!qrUrl && qrString) {
    qrUrl = await QRCode.toDataURL(qrString, { width: 320, margin: 2 });
  }

  if (Array.isArray(data.va_numbers) && data.va_numbers[0]) {
    vaNumber = data.va_numbers[0].va_number;
  } else if (data.bill_key && data.biller_code) {
    vaNumber = `${data.biller_code} - ${data.bill_key}`;
  } else if (data.permata_va_number) {
    vaNumber = data.permata_va_number;
  }

  return {
    gateway: isProd ? 'midtrans_production' : 'midtrans_sandbox',
    isDemo: false,
    gatewayTransactionId: data.transaction_id || order.order_code,
    qrUrl,
    qrString,
    vaNumber,
    redirectUrl,
    instructions: getDefaultInstructions(order.payment_method, { vaNumber }),
    raw: data
  };
}

async function chargeXendit(order) {
  const secretKey = process.env.XENDIT_SECRET_KEY.trim();
  const auth = Buffer.from(`${secretKey}:`).toString('base64');
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Basic ${auth}`
  };

  if (order.payment_method === 'QRIS') {
    const res = await fetch('https://api.xendit.co/qr_codes', {
      method: 'POST',
      headers: { ...headers, 'api-version': '2022-07-31' },
      body: JSON.stringify({
        reference_id: order.order_code,
        type: 'DYNAMIC',
        currency: 'IDR',
        amount: order.total_amount
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Gagal membuat QRIS Xendit.');
    }
    const qrUrl = data.qr_string ? await QRCode.toDataURL(data.qr_string, { width: 320, margin: 2 }) : null;
    return {
      gateway: 'xendit_sandbox',
      isDemo: false,
      gatewayTransactionId: data.id,
      qrUrl,
      qrString: data.qr_string || null,
      vaNumber: null,
      redirectUrl: null,
      instructions: getDefaultInstructions('QRIS'),
      raw: data
    };
  }

  if (['DANA', 'OVO', 'SHOPEEPAY', 'GOPAY'].includes(order.payment_method)) {
    const channelMap = {
      DANA: 'ID_DANA',
      OVO: 'ID_OVO',
      SHOPEEPAY: 'ID_SHOPEEPAY',
      GOPAY: 'ID_DANA'
    };
    const channelCode = channelMap[order.payment_method];
    const channelProperties = {
      success_redirect_url: `${process.env.APP_URL || 'http://localhost:3000'}/transaksi/${order.order_code}`
    };
    if (channelCode === 'ID_OVO') {
      const normalized = order.customer_phone.startsWith('0')
        ? `+62${order.customer_phone.slice(1)}`
        : order.customer_phone.startsWith('+')
          ? order.customer_phone
          : `+62${order.customer_phone}`;
      channelProperties.mobile_number = normalized;
    }

    const res = await fetch('https://api.xendit.co/ewallets/charges', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        reference_id: order.order_code,
        currency: 'IDR',
        amount: order.total_amount,
        checkout_method: 'ONE_TIME_PAYMENT',
        channel_code: channelCode,
        channel_properties: channelProperties
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || 'Gagal membuat tagihan e-wallet Xendit.');
    }
    const redirectUrl =
      data.actions?.desktop_web_checkout_url ||
      data.actions?.mobile_web_checkout_url ||
      data.actions?.mobile_deeplink_checkout_url ||
      null;

    return {
      gateway: 'xendit_sandbox',
      isDemo: false,
      gatewayTransactionId: data.id,
      qrUrl: null,
      qrString: null,
      vaNumber: null,
      redirectUrl,
      instructions: getDefaultInstructions(order.payment_method),
      raw: data
    };
  }

  const bankMap = {
    BANK_BCA: 'BCA',
    BANK_BNI: 'BNI',
    BANK_BRI: 'BRI',
    BANK_MANDIRI: 'MANDIRI'
  };
  const bankCode = bankMap[order.payment_method] || 'BCA';
  const res = await fetch('https://api.xendit.co/callback_virtual_accounts', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      external_id: order.order_code,
      bank_code: bankCode,
      name: (order.customer_name || 'DIPZ STORE').slice(0, 50),
      is_closed: true,
      expected_amount: order.total_amount
    })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Gagal membuat Virtual Account Xendit.');
  }

  return {
    gateway: 'xendit_sandbox',
    isDemo: false,
    gatewayTransactionId: data.id,
    qrUrl: null,
    qrString: null,
    vaNumber: data.account_number || null,
    redirectUrl: null,
    instructions: getDefaultInstructions(order.payment_method, { vaNumber: data.account_number }),
    raw: data
  };
}

async function createGatewayCharge(order) {
  const status = getGatewayStatus();
  if (!status.configured) {
    // Mode Demo transparan: TIDAK membuat QRIS palsu dan TIDAK menganggap pembayaran lunas
    return {
      gateway: 'demo_unconfigured',
      isDemo: true,
      gatewayTransactionId: null,
      qrUrl: null,
      qrString: null,
      vaNumber: null,
      redirectUrl: null,
      instructions: getDefaultInstructions(order.payment_method),
      raw: {
        mode: 'demo',
        message: 'Payment gateway (Midtrans/Xendit Sandbox) belum dikonfigurasi pada file .env. Tidak ada QRIS palsu yang dibuat.'
      }
    };
  }

  if (status.provider === 'midtrans') {
    return chargeMidtrans(order);
  }
  return chargeXendit(order);
}

function verifyMidtransSignature(body) {
  const serverKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  if (!serverKey) return false;
  const { order_id, status_code, gross_amount, signature_key } = body || {};
  if (!order_id || !status_code || !gross_amount || !signature_key) return false;
  const expected = crypto
    .createHash('sha512')
    .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
    .digest('hex');
  return expected.toLowerCase() === String(signature_key).toLowerCase();
}

function verifyXenditToken(headerToken) {
  const expected = (process.env.XENDIT_WEBHOOK_TOKEN || '').trim();
  if (!expected || !headerToken) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(String(headerToken));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function checkGatewayTransactionStatus(tx) {
  const status = getGatewayStatus();
  if (!status.configured || tx.is_demo) {
    return null;
  }

  if (status.provider === 'midtrans') {
    const serverKey = process.env.MIDTRANS_SERVER_KEY.trim();
    const isProd = String(process.env.MIDTRANS_IS_PRODUCTION || 'false').toLowerCase() === 'true';
    const baseUrl = isProd ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
    const auth = Buffer.from(`${serverKey}:`).toString('base64');
    const res = await fetch(`${baseUrl}/v2/${encodeURIComponent(tx.order_code)}/status`, {
      headers: { Accept: 'application/json', Authorization: `Basic ${auth}` }
    });
    if (!res.ok) return null;
    const data = await res.json();
    const ts = data.transaction_status;
    if (ts === 'settlement' || (ts === 'capture' && data.fraud_status === 'accept')) {
      return { mappedStatus: 'PEMBAYARAN_BERHASIL', raw: data };
    }
    if (['deny', 'cancel', 'expire'].includes(ts)) {
      return { mappedStatus: 'GAGAL', raw: data };
    }
    return { mappedStatus: 'MENUNGGU_PEMBAYARAN', raw: data };
  }

  return null;
}

module.exports = {
  PAYMENT_METHODS,
  getGatewayStatus,
  calculateAdminFee,
  createGatewayCharge,
  verifyMidtransSignature,
  verifyXenditToken,
  checkGatewayTransactionStatus
};
