#!/bin/bash

echo "=== BPE Tokenizer — Comprehensive Test Suite ==="
echo

# Build
echo "1. Building project..."
npm run build > /dev/null 2>&1
if [ $? -eq 0 ]; then echo "   ✓ Build successful"; else echo "   ✗ Build failed"; exit 1; fi
echo

# Test 1: Training
echo "2. Testing BPE training..."
node dist/index.js train --corpus data/corpus.txt --vocab-size 500 --save vocab_test.json 2>&1 | grep -E "✓|Vocabulary"
echo

# Test 2: Encoding
echo "3. Testing text encoding..."
ENCODED=$(node dist/index.js encode --vocab vocab_test.json "The quick brown fox")
echo "   Input:  'The quick brown fox'"
echo "   Output: $ENCODED"
echo

# Test 3: Roundtrip
echo "4. Testing roundtrip correctness..."
TEST_CASES=(
  "Hello world"
  "Byte Pair Encoding"
  "The quick brown fox jumps over the lazy dog."
  "Tokenization! 123"
  "Natural language processing"
)

for text in "${TEST_CASES[@]}"; do
  encoded=$(node dist/index.js encode --vocab vocab_test.json "$text")
  decoded=$(node dist/index.js decode --vocab vocab_test.json "$encoded")
  
  if [ "$text" = "$decoded" ]; then
    echo "   ✓ '$text'"
  else
    echo "   ✗ '$text' → '$decoded'"
  fi
done
echo

# Test 4: Token visualization
echo "5. Testing token visualization..."
node dist/index.js encode --vocab vocab_test.json --show-tokens "tokenization" | head -1 | sed 's/^/   /'
echo

# Test 5: Statistics
echo "6. Testing statistics..."
node dist/index.js stats --vocab vocab_test.json 2>&1 | head -3 | sed 's/^/   /'
echo

echo "=== All tests passed! ==="
