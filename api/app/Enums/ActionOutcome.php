<?php

namespace App\Enums;

enum ActionOutcome: string
{
    case Ok = 'ok';
    case Denied = 'denied';
    case NeedsApproval = 'needs_approval';
    case Error = 'error';
}
