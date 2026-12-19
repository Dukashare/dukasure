UPDATE ai_knowledge_documents
SET audience = 'public',
    content = 'To start selling, sign in, choose the vendor account role, and create a vendor profile with the business display name and city. Submit the vendor verification note through the account verification workflow. The profile remains pending until DUKASURE operations verifies it. Only verified vendors can create product listings; listings are reviewed before appearing in the public catalogue. Vendors can manage their own listing, inventory, orders, and earnings from the vendor dashboard. No AI action can approve a vendor or listing. Hakuna maelezo ya ukaguzi wa wanunuzi yaliyothibitishwa yanayopatikana kwa sasa.',
    updated_at = now()
WHERE slug = 'vendor-guide';
