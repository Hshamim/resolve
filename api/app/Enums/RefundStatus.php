<?php

namespace App\Enums;

enum RefundStatus: string
{
    case PendingApproval = 'pending_approval';
    case Processed = 'processed';
    case Rejected = 'rejected';
}
