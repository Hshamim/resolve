<?php

namespace Database\Seeders;

use App\Models\HelpArticle;
use Illuminate\Database\Seeder;

class HelpCenterSeeder extends Seeder
{
    public function run(): void
    {
        $articles = [
            'shipping-times' => ['Shipping times and carriers', <<<'TXT'
                We ship from Denver, Colorado within 1 business day of payment. Standard shipping (UPS Ground or USPS) takes
                3–6 business days in the contiguous US; Express (UPS 2nd Day Air) takes 2 business days. Canada and Australia:
                7–12 business days with DHL.
                If a parcel is more than 3 business days past its estimated delivery date, the agent may: (1) open a trace with
                the carrier, (2) offer to upgrade a replacement to Express at no cost if the customer needs it by a date, and
                (3) refund the shipping fee. Weather and carrier delays are not the customer's fault: be apologetic and specific.
                TXT],
            'returns-refunds' => ['Returns and refunds', <<<'TXT'
                Unused items can be returned within 30 days of delivery for a full refund of the item price. The customer pays
                return shipping unless the item is faulty or we made a mistake.
                Refunds go back to the original payment method within 5–10 business days after the warehouse confirms the
                return. Original shipping fees are not refunded unless the item was faulty or wrong.
                Refund approvals: support agents can process refunds up to $50 themselves. Larger refunds need a manager's approval.
                TXT],
            'exchanges' => ['Exchanges (size or colour)', <<<'TXT'
                Free exchanges within 30 days of delivery for unworn items with tags (boots: worn indoors only, no outdoor wear).
                We send a prepaid return label; the replacement ships as soon as the return is scanned by the carrier, so the
                customer does not wait for it to reach the warehouse. If the new size is out of stock we offer a full refund.
                TXT],
            'damaged-items' => ['Items damaged on arrival', <<<'TXT'
                If an item arrives damaged or a part breaks on first use, ask for a photo. For parts and accessories under $50
                (for example tent poles, stakes, buckles) send a free replacement part or refund the part's value; the customer
                does not need to return anything. For larger items offer a replacement or a full refund including shipping,
                with a prepaid return label.
                TXT],
            'warranty' => ['Warranty (1 year)', <<<'TXT'
                All Kestrel-brand gear has a 1-year warranty against defects in materials and workmanship (seams, zippers,
                buckles, waterproof coatings). Under warranty we repair the item or, if it can't be repaired within 10 business
                days, replace it. Warranty claims are not cash refunds unless no repair or replacement is possible. Normal wear,
                accidents and misuse are not covered. Ask for photos and the order number.
                TXT],
            'address-changes' => ['Changing a delivery address', <<<'TXT'
                The delivery address can be changed while the order status is paid or packed. Once an order has shipped we can't
                change it in our system; the customer can request a redirect with the carrier (UPS My Choice or USPS Package
                Intercept, fees may apply). Always confirm the full new address back to the customer.
                TXT],
            'cancellations' => ['Cancelling an order', <<<'TXT'
                Orders can be cancelled for a full refund while their status is paid. Once packed or shipped, the customer can
                return the item under the normal returns policy instead.
                TXT],
            'discount-codes' => ['Discount codes', <<<'TXT'
                One discount code per order. Codes don't apply to items already on sale, gift cards or shipping. A code can't be
                added after the order is placed, but if the customer contacts us within 7 days and the code was valid for their
                items, the agent may refund the difference.
                TXT],
            'payments-pending-charges' => ['Payments and "double charges"', <<<'TXT'
                When an order is placed the bank shows a pending authorisation. If a payment is retried (for example after a
                card error) a second pending authorisation can appear. Only one is captured; the other disappears within 3–5
                business days, depending on the bank. Check the order: if only one order exists and it is paid once, explain
                this and offer to follow up if the pending charge is still there after 5 business days.
                TXT],
        ];

        foreach ($articles as $slug => [$title, $body]) {
            HelpArticle::query()->updateOrCreate(['slug' => $slug], ['title' => $title, 'body' => preg_replace('/\s+/', ' ', trim($body))]);
        }
    }
}
