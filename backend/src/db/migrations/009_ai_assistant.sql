CREATE TABLE ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  guest_session_id text,
  title text NOT NULL DEFAULT 'New conversation',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_conversation_owner CHECK (
    (user_id IS NOT NULL AND guest_session_id IS NULL)
    OR (user_id IS NULL AND guest_session_id IS NOT NULL)
  )
);

CREATE INDEX ai_conversations_user_updated_idx ON ai_conversations (user_id, updated_at DESC);
CREATE INDEX ai_conversations_guest_updated_idx ON ai_conversations (guest_session_id, updated_at DESC);

CREATE TABLE ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('system', 'user', 'assistant', 'tool')),
  content text NOT NULL,
  tool_name text,
  tool_call_metadata jsonb,
  token_usage jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ai_messages_conversation_created_idx ON ai_messages (conversation_id, created_at DESC);

CREATE TABLE ai_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  message_id uuid NOT NULL REFERENCES ai_messages(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  rating smallint NOT NULL CHECK (rating BETWEEN -1 AND 1),
  feedback text CHECK (char_length(feedback) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai_support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  conversation_id uuid REFERENCES ai_conversations(id) ON DELETE SET NULL,
  category text NOT NULL CHECK (category IN ('marketplace', 'order', 'payment', 'delivery', 'refund', 'dispute', 'account', 'other')),
  subject text NOT NULL,
  description text NOT NULL,
  order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ai_support_tickets_user_created_idx ON ai_support_tickets (user_id, created_at DESC);

CREATE TABLE ai_knowledge_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  audience text NOT NULL CHECK (audience IN ('public', 'buyer', 'vendor', 'operations')),
  content text NOT NULL,
  source text NOT NULL,
  search_vector tsvector,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ai_knowledge_search_idx ON ai_knowledge_documents USING GIN (search_vector);

CREATE FUNCTION ai_knowledge_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A')
    || setweight(to_tsvector('english', coalesce(NEW.content, '')), 'B');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

CREATE TRIGGER ai_knowledge_search_vector_trigger
BEFORE INSERT OR UPDATE OF title, content ON ai_knowledge_documents
FOR EACH ROW EXECUTE FUNCTION ai_knowledge_search_vector_update();

INSERT INTO ai_knowledge_documents (slug, title, audience, content, source) VALUES
('marketplace-overview', 'DUKASURE marketplace overview', 'public',
 'DUKASURE is a Kenya-focused marketplace. Buyers browse verified listings, place separate orders per vendor, and pay through Safaricom M-PESA STK Push. Escrow protects the buyer and vendor until eligible delivery and release conditions are met.',
 'docs/ai-chatbot-knowledge.md'),
('buyer-guide', 'Buyer guide', 'buyer',
 'Browse and compare listings, check availability and stock, add products to the cart, and create one order per vendor. Review the delivery address and total before checkout. Never share an M-PESA PIN.',
 'docs/ai-chatbot-knowledge.md'),
('mpesa-instructions', 'M-PESA payment instructions', 'buyer',
 'An STK Push sends an approved Safaricom M-PESA prompt to the buyer phone. Confirm only from the official M-PESA prompt. Do not share your PIN. A pending payment is not confirmed until DUKASURE receives and validates a matching callback.',
 'docs/ai-chatbot-knowledge.md'),
('mpesa-troubleshooting', 'M-PESA troubleshooting', 'buyer',
 'If a prompt was received and the order is still pending, wait for the callback and refresh the current payment status. If the status is unknown or delayed, do not start a blind duplicate payment. Use payment support with the order reference.',
 'docs/ai-chatbot-knowledge.md'),
('escrow-explanation', 'Escrow explanation', 'buyer',
 'Confirmed funds may be held in escrow. DUKASURE tracks escrow status as held, released, or refunded. The assistant cannot release, freeze, or refund money and must not claim that funds moved unless backend transaction state confirms it.',
 'docs/ai-chatbot-knowledge.md'),
('delivery-confirmation', 'Delivery and confirmation', 'buyer',
 'Delivery confirmation may require a buyer-only OTP workflow. Until that provider is configured, delivery confirmation is unavailable and the assistant must explain that limitation rather than claiming confirmation occurred.',
 'docs/ai-chatbot-knowledge.md'),
('refund-policy', 'Refund policy', 'buyer',
 'Refund status must come from actual payment and escrow records. DUKASURE does not automatically promise a refund. Open a dispute or support ticket for an unresolved eligible case.',
 'docs/ai-chatbot-knowledge.md'),
('dispute-policy', 'Dispute policy', 'buyer',
 'A dispute may be opened only for an eligible order and freezes escrow. The assistant cannot resolve a dispute or independently change escrow. It can explain the case and help create support escalation.',
 'docs/ai-chatbot-knowledge.md'),
('vendor-guide', 'Vendor guide', 'public',
 'Only a verified vendor profile can create approved listing workflows. Listings should use accurate names, descriptions, prices, stock, and images. Vendor account actions are permission checked.',
 'docs/ai-chatbot-knowledge.md'),
('listing-policy', 'Product listing policy', 'public',
 'Listings must be accurate and not use misleading prices, prohibited contact redirection, copied descriptions, or unsupported claims. MOQ, variants, pre-order terms, and stock must match the actual listing.',
 'docs/ai-chatbot-knowledge.md'),
('account-security', 'Account and security', 'public',
 'Never share passwords, authentication tokens, M-PESA PINs, or unnecessary national ID numbers. DUKASURE uses Firebase authentication and server-side role checks.',
 'docs/ai-chatbot-knowledge.md'),
('human-support', 'Human support escalation', 'public',
 'For unresolved payment, order, dispute, delivery, or account issues, the assistant can create a support ticket with the customer reference and a clear description. Operators follow up according to ticket status.',
 'docs/ai-chatbot-knowledge.md');
