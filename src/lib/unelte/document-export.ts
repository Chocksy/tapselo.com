import { renderCashbook } from "../generators/cashbook.ts";
import { renderAviz } from "../generators/aviz.ts";
import { renderCashOrder } from "../generators/cash-order.ts";
import { renderNir } from "../generators/nir.ts";
import { renderPvAnulareBon } from "../generators/pv-anulare-bon.ts";
import { renderInventarAnualLista, renderInventarAnualPv } from "../generators/inventar-anual.ts";
import { renderModelImputernicire } from "../generators/model-imputernicire.ts";
import { renderPvPredarePrimire } from "../generators/pv-predare-primire.ts";
import { renderOrdinDeDeplasare } from "../generators/ordin-de-deplasare.ts";
import { renderPurchaseSlip } from "../generators/purchase-slip.ts";
import { renderWarehouseCard } from "../generators/warehouse-card.ts";
import { renderFoodConformityDeclaration } from "../generators/food-conformity-declaration.ts";
import { renderFridgeCleaningLog, renderFridgeTempLog } from "../generators/fridge-temp-log.ts";
import { renderEvidentaDeseuri } from "../generators/evidenta-deseuri.ts";
import type { EvidentaDeseuriPayload } from "./evidenta-deseuri-types.ts";
import { downloadEvidentaDeseuriExcel } from "./evidenta-deseuri-xlsx.ts";
import type { FridgeCleaningLogPayload, FridgeTempLogPayload } from "./fridge-temp-types.ts";
import type {
  AvizPayload,
  CashbookPayload,
  CashOrderPayload,
  DraftRecord,
  NirPayload,
  PurchaseSlipPayload,
  PvAnulareBonPayload,
  InventarAnualListaPayload,
  InventarAnualPvPayload,
  PvPredarePrimirePayload,
  OrdinDeDeplasarePayload,
  ModelImputernicirePayload,
  WarehouseCardPayload,
  FoodConformityPayload,
} from "../generators/types.ts";
import { cashbookXlsx, downloadBlob, XLSX_MIME } from "./spreadsheet.ts";

const LOCAL_DRAFT: DraftRecord = {
  kind: "local",
  payload: null,
  expires_at: null,
};

export function cashbookHtml(payload: CashbookPayload): string {
  return renderCashbook(payload, { ...LOCAL_DRAFT, kind: "cashbook" }, { local: true });
}

export function nirHtml(payload: NirPayload): string {
  return renderNir(payload, { ...LOCAL_DRAFT, kind: "nir" }, { local: true });
}

/**
 * Opens the printable document in a new tab. Must run inside the click handler (popup blockers).
 * No "noopener" feature: with it, window.open always returns null and the tab stays blank.
 * The opener link is cut by hand before writing, and every user text in `html` is escaped by the renderers.
 */
export function openPrintHtml(html: string): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.opener = null;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}

export function downloadCashbookExcel(payload: CashbookPayload, filename?: string): void {
  const blob = new Blob([cashbookXlsx(payload) as Uint8Array<ArrayBuffer>], { type: XLSX_MIME });
  const date = payload.date.replace(/-/g, "");
  downloadBlob(blob, filename ?? `registru-de-casa-${date}.xlsx`);
}

export function downloadNirPdfViaPrint(payload: NirPayload): boolean {
  return openPrintHtml(nirHtml(payload));
}

export function purchaseSlipHtml(payload: PurchaseSlipPayload, pageSize: "A4" | "A5" = "A4", blank = false): string {
  return renderPurchaseSlip(payload, { ...LOCAL_DRAFT, kind: "purchase_slip" }, { local: true, pageSize, blank });
}

export function downloadPurchaseSlipPdfViaPrint(payload: PurchaseSlipPayload, pageSize: "A4" | "A5" = "A4"): boolean {
  return openPrintHtml(purchaseSlipHtml(payload, pageSize));
}

export function downloadCashbookPdfViaPrint(payload: CashbookPayload): boolean {
  return openPrintHtml(cashbookHtml(payload));
}

export function warehouseCardHtml(payload: WarehouseCardPayload, blank = false): string {
  return renderWarehouseCard(payload, { ...LOCAL_DRAFT, kind: "warehouse_card" }, { local: true, blank });
}

export function downloadWarehouseCardPdfViaPrint(payload: WarehouseCardPayload): boolean {
  return openPrintHtml(warehouseCardHtml(payload));
}

export function downloadWarehouseCardBlankPdfViaPrint(payload: WarehouseCardPayload): boolean {
  return openPrintHtml(warehouseCardHtml(payload, true));
}

export function cashOrderHtml(payload: CashOrderPayload, pageSize: "A4" | "A5" = "A4", blank = false): string {
  return renderCashOrder(payload, { ...LOCAL_DRAFT, kind: "cash_order" }, { local: true, pageSize, blank });
}

export function downloadCashOrderPdfViaPrint(payload: CashOrderPayload, pageSize: "A4" | "A5" = "A4"): boolean {
  return openPrintHtml(cashOrderHtml(payload, pageSize));
}

export function avizHtml(payload: AvizPayload, pageSize: "A4" | "A5" = "A4", blank = false): string {
  return renderAviz(payload, { ...LOCAL_DRAFT, kind: "aviz" }, { local: true, pageSize, blank });
}

export function downloadAvizPdfViaPrint(payload: AvizPayload, pageSize: "A4" | "A5" = "A4"): boolean {
  return openPrintHtml(avizHtml(payload, pageSize));
}

export function foodConformityHtml(payload: FoodConformityPayload): string {
  return renderFoodConformityDeclaration(payload, { ...LOCAL_DRAFT, kind: "food_conformity" }, { local: true });
}

export function downloadFoodConformityPdfViaPrint(payload: FoodConformityPayload): boolean {
  return openPrintHtml(foodConformityHtml(payload));
}

export function fridgeTempLogHtml(payload: FridgeTempLogPayload, blank = false, landscape = true): string {
  return renderFridgeTempLog(payload, { ...LOCAL_DRAFT, kind: "local" }, { local: true, blank, landscape });
}

export function downloadFridgeTempLogPdfViaPrint(payload: FridgeTempLogPayload, landscape = true): boolean {
  return openPrintHtml(fridgeTempLogHtml(payload, false, landscape));
}

export function downloadFridgeTempLogBlankPdfViaPrint(payload: FridgeTempLogPayload, landscape = true): boolean {
  return openPrintHtml(fridgeTempLogHtml(payload, true, landscape));
}

export function fridgeCleaningLogHtml(payload: FridgeCleaningLogPayload, blank = false): string {
  return renderFridgeCleaningLog(payload, { ...LOCAL_DRAFT, kind: "local" }, { local: true, blank });
}

export function downloadFridgeCleaningLogPdfViaPrint(payload: FridgeCleaningLogPayload): boolean {
  return openPrintHtml(fridgeCleaningLogHtml(payload));
}

export function pvAnulareBonHtml(payload: PvAnulareBonPayload, blank = false): string {
  return renderPvAnulareBon(payload, { ...LOCAL_DRAFT, kind: "pv_anulare_bon" }, { local: true, blank });
}

export function downloadPvAnulareBonPdfViaPrint(payload: PvAnulareBonPayload): boolean {
  return openPrintHtml(pvAnulareBonHtml(payload));
}

export function pvPredarePrimireHtml(payload: PvPredarePrimirePayload, blank = false): string {
  return renderPvPredarePrimire(payload, { ...LOCAL_DRAFT, kind: "pv_predare_primire" }, { local: true, blank });
}

export function downloadPvPredarePrimirePdfViaPrint(payload: PvPredarePrimirePayload): boolean {
  return openPrintHtml(pvPredarePrimireHtml(payload));
}

export function inventarAnualListaHtml(payload: InventarAnualListaPayload, blank = false): string {
  return renderInventarAnualLista(payload, { ...LOCAL_DRAFT, kind: "inventar_anual_lista" }, { local: true, blank });
}

export function downloadInventarAnualListaPdfViaPrint(payload: InventarAnualListaPayload): boolean {
  return openPrintHtml(inventarAnualListaHtml(payload));
}

export function inventarAnualPvHtml(payload: InventarAnualPvPayload, blank = false): string {
  return renderInventarAnualPv(payload, { ...LOCAL_DRAFT, kind: "inventar_anual_pv" }, { local: true, blank });
}

export function downloadInventarAnualPvPdfViaPrint(payload: InventarAnualPvPayload): boolean {
  return openPrintHtml(inventarAnualPvHtml(payload));
}

export function ordinDeDeplasareHtml(payload: OrdinDeDeplasarePayload, blank = false): string {
  return renderOrdinDeDeplasare(payload, { ...LOCAL_DRAFT, kind: "ordin_de_deplasare" }, { local: true, blank });
}

export function downloadOrdinDeDeplasarePdfViaPrint(payload: OrdinDeDeplasarePayload): boolean {
  return openPrintHtml(ordinDeDeplasareHtml(payload));
}

export function modelImputernicireHtml(payload: ModelImputernicirePayload, blank = false): string {
  return renderModelImputernicire(payload, { ...LOCAL_DRAFT, kind: "model_imputernicire" }, { local: true, blank });
}

export function downloadModelImputernicirePdfViaPrint(payload: ModelImputernicirePayload): boolean {
  return openPrintHtml(modelImputernicireHtml(payload));
}

export function evidentaDeseuriHtml(payload: EvidentaDeseuriPayload, blank = false): string {
  return renderEvidentaDeseuri(payload, { ...LOCAL_DRAFT, kind: "evidenta_deseuri" }, { local: true, blank });
}

export function downloadEvidentaDeseuriPdfViaPrint(payload: EvidentaDeseuriPayload): boolean {
  return openPrintHtml(evidentaDeseuriHtml(payload));
}

export function downloadEvidentaDeseuriBlankPdfViaPrint(payload: EvidentaDeseuriPayload): boolean {
  return openPrintHtml(evidentaDeseuriHtml(payload, true));
}

export { downloadEvidentaDeseuriExcel };
