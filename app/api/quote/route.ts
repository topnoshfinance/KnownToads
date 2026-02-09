import { NextRequest, NextResponse } from 'next/server';
import { createTradeCall, setApiKey } from '@zoralabs/coins-sdk';
import { Address } from 'viem';

const ZORA_QUOTE_SLIPPAGE = 0.05;

// Set API key if available
const apiKey = process.env.ZORA_API_KEY;
if (apiKey) {
  setApiKey(apiKey);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sellToken, buyToken, sellAmount, takerAddress } = body;

    // Validate required parameters
    if (!sellToken || !buyToken || !sellAmount || !takerAddress) {
      return NextResponse.json(
        { error: 'Missing required parameters: sellToken, buyToken, sellAmount, takerAddress' },
        { status: 400 }
      );
    }

    // Validate sellAmount is a valid numeric string
    if (isNaN(Number(sellAmount)) || Number(sellAmount) <= 0) {
      return NextResponse.json(
        { error: 'Invalid sellAmount: must be a positive number' },
        { status: 400 }
      );
    }

    if (!apiKey) {
      console.error('[Quote API] ZORA_API_KEY not set in environment variables');
      return NextResponse.json(
        { error: 'Server configuration error: API key not configured' },
        { status: 500 }
      );
    }

    console.log('[Quote API] Fetching quote from Zora SDK:', {
      sellToken,
      buyToken,
      sellAmount,
    });

    // Use Zora SDK's createTradeCall to get accurate quote
    // This is the same method used during actual trade execution
    const quoteResponse = await createTradeCall({
      sell: {
        type: "erc20",
        address: sellToken as Address,
      },
      buy: {
        type: "erc20",
        address: buyToken as Address,
      },
      amountIn: BigInt(sellAmount),
      slippage: ZORA_QUOTE_SLIPPAGE,
      sender: takerAddress as Address,
      recipient: takerAddress as Address,
    });

    console.log('[Quote API] Quote successful:', {
      amountOut: quoteResponse.quote.amountOut,
      slippage: quoteResponse.quote.slippage,
    });

    // Format response to match expected structure
    // Note: amountOut from SDK is a string, keep it as string for API response
    const formattedQuote = {
      buyAmount: quoteResponse.quote.amountOut, // Already a string from SDK
      sellAmount: sellAmount,
      buyToken: buyToken,
      sellToken: sellToken,
    };

    return NextResponse.json({ quote: formattedQuote });
  } catch (error) {
    console.error('[Quote API] Error:', error);
    
    // Return null quote for expected failures (no liquidity, etc.)
    // Check for SDK-specific error types
    if (error instanceof Error) {
      const errorMessage = error.message.toLowerCase();
      if (errorMessage.includes('no liquidity') || 
          errorMessage.includes('quote failed') ||
          errorMessage.includes('insufficient liquidity')) {
        return NextResponse.json({ quote: null });
      }
    }
    
    return NextResponse.json(
      { error: 'Failed to fetch quote' },
      { status: 500 }
    );
  }
}
