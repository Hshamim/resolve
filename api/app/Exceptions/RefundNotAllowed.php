<?php

namespace App\Exceptions;

use RuntimeException;

/** A refund request broke a business rule. The message is safe to show to users and to the model. */
class RefundNotAllowed extends RuntimeException {}
