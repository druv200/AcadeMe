import crypto from 'crypto';
import Razorpay from 'razorpay';
import { inMemoryStore } from '../config/database.js';
import { config } from '../config/env.js';

let razorpayClient = null;
if (config.razorpayKeyId && config.razorpayKeySecret) {
  try {
    razorpayClient = new Razorpay({
      key_id: config.razorpayKeyId,
      key_secret: config.razorpayKeySecret,
    });
  } catch (err) {
    console.warn('[Razorpay] Initialization note:', err.message);
  }
}

/**
 * Razorpay Route Multi-Split Settlement Service (PRD Section 5 & 7)
 * Executes complex institutional multi-split payouts (Core Tuition, Transport, Uniforms)
 */
export class RazorpayRouteService {
  static async processFeeSplit({ student_id, invoice_id, total_amount_inr, splits }) {
    const splitTotal = splits.reduce((total, item) => total + Number(item.amount_inr), 0);
    if (Math.abs(splitTotal - Number(total_amount_inr)) > 0.01) {
      const error = new Error('Split amounts must add up exactly to the invoice total.');
      error.statusCode = 400;
      throw error;
    }

    // Total in paise as required by Razorpay API
    const totalPaise = Math.round(total_amount_inr * 100);

    const transferItems = splits.map((item) => ({
      account: item.merchant_account_id,
      amount: Math.round(item.amount_inr * 100),
      currency: 'INR',
      notes: {
        student_reference: student_id,
        invoice_reference: invoice_id,
      },
    }));

    let liveOrderId = null;

    // Call the live Razorpay API only when credentials exist. Development may use a clearly
    // labelled simulated order; production never reports a fabricated payment order as live.
    if (razorpayClient) {
      try {
        const order = await razorpayClient.orders.create({
          amount: totalPaise,
          currency: 'INR',
          receipt: `rcpt_${(invoice_id || 'inv').slice(-10)}_${Date.now().toString().slice(-4)}`,
          transfers: transferItems.length > 0 ? transferItems : undefined,
          notes: {
            student_id,
            invoice_id,
          },
        });
        liveOrderId = order.id;
      } catch (rzpErr) {
        const error = new Error(rzpErr.error?.description || 'Razorpay could not create the payment order.');
        error.statusCode = 502;
        throw error;
      }
    } else if (config.allowDemoPayments) {
      liveOrderId = `demo_order_${crypto.randomBytes(8).toString('hex')}`;
    } else {
      const error = new Error('Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
      error.statusCode = 503;
      throw error;
    }

    let existingInvoice = inMemoryStore.feeInvoices.find((inv) => inv.invoice_id === invoice_id);
    if (!existingInvoice) {
      existingInvoice = {
        invoice_id: invoice_id || `INV-${Date.now().toString().slice(-4)}`,
        student_id: student_id || 'PER-1001',
        student_name: 'Registered Student',
        gross_due_inr: total_amount_inr,
        due_date: new Date().toISOString().split('T')[0],
        payment_status: 'Unpaid',
        razorpay_link_token: `rzp_link_${(invoice_id || 'inv').toLowerCase()}`,
        razorpay_order_id: liveOrderId,
        splits_metadata: splits,
        created_at: new Date(),
      };
      inMemoryStore.feeInvoices.unshift(existingInvoice);
    } else {
      existingInvoice.razorpay_order_id = liveOrderId;
      existingInvoice.splits_metadata = splits;
    }

    return {
      status: 'INVOICE_ORDER_PROVISIONED',
      razorpay_order_id: liveOrderId,
      currency: 'INR',
      amount_paise: totalPaise,
      transfers_count: transferItems.length,
      transfers: transferItems,
      settlement_route_type: razorpayClient ? 'RAZORPAY_ROUTE_INSTANT_DIRECT' : 'DEMO_ONLY_NO_PAYMENT',
      is_live_payment: Boolean(razorpayClient),
    };
  }

  static async markInvoiceSettled(invoice_id) {
    const invoice = inMemoryStore.feeInvoices.find((inv) => inv.invoice_id === invoice_id);
    if (!invoice) {
      const error = new Error(`Invoice not found: ${invoice_id}`);
      error.statusCode = 404;
      throw error;
    }
    invoice.payment_status = 'Settled';
    invoice.paid_at = new Date();
    return invoice;
  }
}

