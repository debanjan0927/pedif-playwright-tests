import { test, expect } from '@playwright/test';
import path from 'path';

const PDF_DIR = 'D:/PDF INVOICES';
const pdf = (filename) => path.join(PDF_DIR, filename);

test.use({
  locale: 'de-DE',
  viewport: {
    height: 600,
    width: 1280,
  },
});

test('create new INVOIC OUT service end-to-end', async ({ page }) => {
// Dynamic random test data per run
  const pickRandom = (items) => items[Math.floor(Math.random() * items.length)];
  const randomDigits = Math.floor(1000 + Math.random() * 9000);

  const testData = {
    vatDescription: pickRandom([
      `21% and 10% VAT (Ref ${randomDigits})`,
      `Reduced 7% + Standard 19% MwSt #${randomDigits}`,
      `0% Export & 21% IVA - Case ${randomDigits}`,
      `Mixed EU VAT rates (${randomDigits})`,
    ]),
    unitPair: pickRandom([
      { name: 'UND', edifact: 'PCE' },
      { name: 'STK', edifact: 'PCE' },
      { name: 'KGM', edifact: 'KGM' },
      { name: 'LTR', edifact: 'LTR' },
      { name: 'MTR', edifact: 'MTR' },
    ]),
    notificationEmail: `debanjan+notif${randomDigits}@deeplogicai.tech`,
    copyEmail: `debanjan+copy${randomDigits}@deeplogicai.tech`,
  };

  console.log('Running test with randomized data:', testData);
    
  // 1. Login
 await page.goto('https://testauth.supedio.com/sign-in?next=https://testpedif.supedio.com/', {
  waitUntil: 'domcontentloaded',
  timeout: 60000,
});
  await page.getByTestId('emailOrUsername').fill('qa-tester@supedio.com');
  await page.getByTestId('password').fill('Demo@123');
  await page.getByTestId('signInSubmit').click();

  // 2. Step 1: Service-Typ
  await page.getByTestId('createNewService').click();
  await page.getByRole('button', { name: /Neuen Service anlegen|Create new service/i }).click();
  await page.getByTestId('service_ticket_v01______p_service_ticket______s_service_ticket______document_type_opt_invoice').check();
  await page.getByTestId('service_ticket_v01______p_service_ticket______s_service_ticket______s_service_type______service_type_opt_out').check();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 3. Step 2: Dokumenten Check-in
  await page.getByTestId('service_ticket_v01______p_out_documents_checkin______s_document_checkin______checkin_channel').selectOption('428');
  const xrechnungCheckbox = page.getByTestId('service_ticket_v01______p_out_documents_checkin______s_document_delivery______target_format_opt_xrechnung');
  const zielformatBtn = page.getByRole('button', { name: /Zielformat Diese Formate|Target format/i });

  await zielformatBtn.scrollIntoViewIfNeeded();
  await zielformatBtn.click();
  await xrechnungCheckbox.check({ force: true });
  await page.keyboard.press('Escape');
  await page.getByTestId('service_ticket_v01______p_out_documents_checkin______s_document_delivery______s_partner_ebill______sent_ebills_opt_no').check();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 4. Step 3: Sprache & Beispieldokumente
  await page.getByTestId('service_ticket_v01______p_document_information______s_document_checkin______document_languages_german').evaluate((el) => el.click());
  await page.getByTestId('service_ticket_v01______p_document_information______s_document_checkin______document_languages_spanish').evaluate((el) => el.click());
  await page.getByTestId('service_ticket_v01______p_document_information______s_document_checkin______document_upload').setInputFiles([
    pdf('3954_0010469203_10263471_ID_15472454.pdf'),
    pdf('3954_0010763766__10324621_ID_17348106.pdf'),
    pdf('0010752008_-_10321843__3954_ID_17252918.pdf'),
    pdf('Hosp_Clinic_de_Barcelona_Pedido_num_9219934.pdf'),
    pdf('Hosp_Clinic_de_Barcelona_Pedido_num_10310216.pdf'),
    pdf('Hosp_Clinic_de_Barcelona_Pedido_num_10311651.pdf'),
    pdf('Hosp_Clinic_de_Barcelona_Pedido_num_10313785.pdf'),
    pdf('Hosp_Clinic_de_Barcelona_Pedido_num_10317000.pdf'),
    pdf('Hosp_Clinic_de_Barcelona_Pedido_num_10318890.pdf'),
    pdf('Hosp_Clinic_de_Barcelona_Pedido_num_10320254.pdf'),
    pdf('Hosp_Clinic_de_Barcelona_Pedido_num_10321623.pdf'),
  ]);
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 5. Formateinstellungen (Replaced dynamic UUIDs with stable PDF filenames)
  await page.getByRole('button', { name: /Mehrseitig|Multi-page/i }).click();
  await page.getByTestId('service_ticket_v01______p_format_settings______s_format_settings______s_supporting_one_sided_docs______one_sided_support_docs').click();
  await page.getByRole('button', { name: 'Hosp_Clinic_de_Barcelona_Pedido_num_9219934.pdf' }).click();
  await page.getByRole('button', { name: /Auswahl bestätigen|Confirm selection/i }).click();

  await page.getByTestId('service_ticket_v01______p_format_settings______s_format_settings______s_supporting_multi_sided_docs______multi_sided_support_docs').click();
  await page.getByRole('button', { name: '3954_0010469203_10263471_ID_15472454.pdf' }).click();
  await page.getByRole('button', { name: /Auswahl bestätigen|Confirm selection/i }).click();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 6. Finanzkonfiguration
  await page.getByTestId('service_ticket_v01______p_financial_configuration______s_financial_configuration______what_currencies_opt_usd').uncheck();
  await page.getByTestId('service_ticket_v01______p_financial_configuration______s_financial_configuration______what_currencies_opt_eur').check();
  await page.getByTestId('service_ticket_v01______p_financial_configuration______s_financial_configuration______what_vat_opt_19').uncheck();
  await page.getByTestId('service_ticket_v01______p_financial_configuration______s_financial_configuration______what_vat_opt_other').check();
  await page.getByTestId('service_ticket_v01______p_financial_configuration______s_financial_configuration______s_describe_other_vat______describe').fill('21% and 10% VAT');

  await page.getByTestId('service_ticket_v01______p_financial_configuration______s_financial_configuration______s_describe_other_vat______vat_other_support_docs').click();
  await page.getByRole('button', { name: 'Hosp_Clinic_de_Barcelona_Pedido_num_9219934.pdf' }).click();
  await page.getByRole('button', { name: '3954_0010763766__10324621_ID_17348106.pdf' }).click();
  await page.getByRole('button', { name: /Auswahl bestätigen|Confirm selection/i }).click();

  await page.getByTestId('service_ticket_v01______p_financial_configuration______s_financial_configuration______net_prices_for_each_opt_yes').check();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 7. Typen & Struktur
  await page.getByTestId('service_ticket_v01______p_type_and_structure______s_type_and_structure______collective_invoices').nth(1).click();
  await page.getByTestId('service_ticket_v01______p_type_and_structure______s_type_and_structure______billing_periods').nth(1).click();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 8. Kunden- & Bestellreferenzen
  await page.getByTestId('service_ticket_v01______p_customer_and_order_references______s_customer_and_order_references______s_supporting_customer_order_references_docs______s_supporting_header_docs______header_support_docs').click();
  await page.getByRole('button', { name: 'Hosp_Clinic_de_Barcelona_Pedido_num_9219934.pdf' }).click();
  await page.getByRole('button', { name: /Auswahl bestätigen|Confirm selection/i }).click();
  await page.getByTestId('service_ticket_v01______p_customer_and_order_references______s_customer_and_order_references______delivery_notes_references_opt_no').check();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 9. Adress- und Kontaktinformationen
  await page.getByTestId('service_ticket_v01______p_address_and_contact_information______s_address_and_contact_information______different_billing_addresses_opt_no').check();
  await page.getByTestId('service_ticket_v01______p_address_and_contact_information______s_address_and_contact_information______delivery_addresses_on_doc_opt_yes').check();
  await page.getByTestId('service_ticket_v01______p_address_and_contact_information______s_address_and_contact_information______s_supporting_delivery_addresses_on_doc_docs______delivery_addresses_on_doc_support_docs').click();
  await page.getByRole('button', { name: 'Hosp_Clinic_de_Barcelona_Pedido_num_9219934.pdf' }).click();
  await page.getByRole('button', { name: /Auswahl bestätigen|Confirm selection/i }).click();

  await page.getByTestId('service_ticket_v01______p_address_and_contact_information______s_address_and_contact_information______special_delivery_details_included_opt_yes').check();
  await page.getByTestId('service_ticket_v01______p_address_and_contact_information______s_address_and_contact_information______s_supporting_special_delivery_details_included_docs______special_delivery_details_included_support_docs').click();
  await page.getByRole('button', { name: 'Hosp_Clinic_de_Barcelona_Pedido_num_10311651.pdf' }).click();
  await page.getByRole('button', { name: /Auswahl bestätigen|Confirm selection/i }).click();

  await page.getByTestId('service_ticket_v01______p_address_and_contact_information______s_address_and_contact_information______contain_info_about_e_delivery_opt_no').check();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 10. Lieferung & Zeitplanung
  await page.getByTestId('service_ticket_v01______p_delivery_and_timing______s_delivery_and_timing______delivery_date_on_doc_opt_yes').check();
  await page.getByTestId('service_ticket_v01______p_delivery_and_timing______s_delivery_and_timing______is_no_of_pkgs_listed_opt_no').check();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 11. Zahlungs- und Finanzbedingungen
  await page.getByTestId('service_ticket_v01______p_payment_and_financial_terms______s_payment_and_financial_terms______s_supporting_payment_terms_docs______payment_terms_support_docs').click();
  await page.getByRole('button', { name: '3954_0010763766__10324621_ID_17348106.pdf' }).click();
  await page.getByRole('button', { name: /Auswahl bestätigen|Confirm selection/i }).click();
  await page.getByTestId('service_ticket_v01______p_payment_and_financial_terms______s_payment_and_financial_terms______advance_payments_opt_no').check();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 12. Preise und Rabatte
  await page.getByTestId('service_ticket_v01______p_pricing_and_discounts______s_pricing_and_discounts______surcharges_opt_no').check();
  await page.getByTestId('service_ticket_v01______p_pricing_and_discounts______s_pricing_and_discounts______service_surcharges_opt_no').check();
  await page.getByTestId('service_ticket_v01______p_pricing_and_discounts______s_pricing_and_discounts______additional_material_costs_opt_no').check();
  await page.getByTestId('service_ticket_v01______p_pricing_and_discounts______s_pricing_and_discounts______discounts_opt_no').check();
  await page.getByTestId('service_ticket_v01______p_pricing_and_discounts______s_pricing_and_discounts______quantities_wo_calc_opt_no').check();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 13. Einheit Zuweisung
  await page.locator('input[type="text"]:visible').first().fill(testData.unitPair.name);
  await page.getByRole('combobox').selectOption(testData.unitPair.edifact);
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 14. Zusätzliche Dienstleistungen
  await page.getByTestId('service_ticket_v01______p_additional_services______s_additional_services______attachments_to_doc_opt_no').check();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 15. Geschäftspartner
  await page.getByTestId('service_ticket_v01______p_partner_email_x_invoice_business_partners______s_if_tc_is_partner_email______recipient_info_from_email_opt_no').check();
  await page.getByTestId('service_ticket_v01______p_partner_email_x_invoice_business_partners______s_if_tc_is_partner_email______s_recipient_info_from_pdf______recipient_info_from_pdf_opt_no').check();
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 16. Kommunikation
  await page.getByTestId('service_ticket_v01______p_communication______s_communication______forward_notifications______0').fill(testData.notificationEmail);
  await page.getByTestId('service_ticket_v01______p_communication______s_communication______email_address_for_target_format_copy______0').fill(testData.copyEmail);
  await page.getByRole('button', { name: /Weiter|Continue/i }).click();

  // 17. Überprüfen und Abschließen + Dynamic URL Assertion
  await page.getByRole('button', { name: /Absenden|Submit/i }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Absenden|Submit/i }).click();
  await expect(page).toHaveURL(/\/services\/\d+\/partners/, { timeout: 30000 });
});