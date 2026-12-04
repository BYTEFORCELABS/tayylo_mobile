// Import clients from a CSV file or pasted rows.
// Port of the web's src/components/settings/import-dialog.tsx.

import * as React from "react";
import { Platform, StyleSheet, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { FileUp } from "lucide-react-native";
import { Dialog, DialogFooter } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { toast } from "@/components/ui/toast";
import { customerRepo } from "@/lib/api/repos";
import { colors } from "@/theme/tokens";

type Row = { fullName: string; phone?: string; email?: string; notes?: string };

/**
 * Splits CSV text into records of fields. Quoted fields may contain commas,
 * doubled quotes ("") and line breaks (notes often do).
 */
function splitCsv(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let cur = "";
  let quoted = false;
  const endField = () => {
    record.push(cur.trim());
    cur = "";
  };
  const endRecord = () => {
    endField();
    if (record.some(Boolean)) records.push(record);
    record = [];
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === "," && !quoted) endField();
    else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      endRecord();
    } else cur += ch;
  }
  endRecord();
  return records;
}

type Column = "fullName" | "phone" | "email" | "notes";

/** Header names we recognise, including those of Settings → Export's CSV. */
const HEADER_NAMES: Record<string, Column> = {
  "full name": "fullName",
  fullname: "fullName",
  name: "fullName",
  phone: "phone",
  phones: "phone",
  "phone number": "phone",
  email: "email",
  "email address": "email",
  notes: "notes",
  note: "notes",
};

/** Without a header row, columns are read in this order (as the dialog says). */
const DEFAULT_COLUMNS: Column[] = ["fullName", "phone", "email", "notes"];

function parseCsv(text: string): Row[] {
  const records = splitCsv(text);
  if (records.length === 0) return [];

  // A header row (such as an exported file's "Full Name,Phone,Email,Tags,…")
  // says where each column is; columns we don't import, like Tags, are skipped.
  const header = records[0].map(h => HEADER_NAMES[h.toLowerCase()]);
  const hasHeader = header[0] === "fullName";
  const columns: (Column | undefined)[] = hasHeader ? header : DEFAULT_COLUMNS;

  return (hasHeader ? records.slice(1) : records)
    .map(fields => {
      const row: Row = { fullName: "" };
      columns.forEach((col, i) => {
        const value = fields[i]?.trim();
        if (!col || !value) return;
        // An exported client with several numbers has them as "a, b"; the
        // import takes one number per client, so keep the first.
        row[col] = col === "phone" ? value.split(",")[0].trim() : value;
      });
      return row;
    })
    .filter(r => r.fullName);
}

const MONO = Platform.select({ ios: "Menlo", default: "monospace" });

export function ImportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Import clients"
      description="One client per row: name, phone, email, notes. Only the name is required. A CSV exported from Tayylo works as it is."
    >
      <ImportForm onOpenChange={onOpenChange} />
    </Dialog>
  );
}

function ImportForm({ onOpenChange }: { onOpenChange: (o: boolean) => void }) {
  const [csv, setCsv] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const rows = React.useMemo(() => parseCsv(csv), [csv]);

  const chooseFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ["text/csv", "text/comma-separated-values", "text/plain", "application/vnd.ms-excel"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (res.canceled || !res.assets?.[0]) return;
      setCsv(await new File(res.assets[0].uri).text());
    } catch {
      toast.error("Couldn't read that file");
    }
  };

  const run = async () => {
    if (rows.length === 0) return;
    setBusy(true);
    try {
      const count = await customerRepo.importCustomers(rows);
      toast.success(`Imported ${count} ${count === 1 ? "client" : "clients"}`);
      onOpenChange(false);
    } catch {
      toast.error("Import failed. Nothing was added.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="secondary" block icon={FileUp} onPress={chooseFile}>
        Choose a CSV file
      </Button>

      <View style={styles.or}>
        <View style={styles.rule} />
        <Text variant="caption" color={colors.textTertiary}>
          or paste rows
        </Text>
        <View style={styles.rule} />
      </View>

      <Textarea
        accessibilityLabel="CSV rows"
        rows={5}
        value={csv}
        onChangeText={setCsv}
        autoCapitalize="none"
        autoCorrect={false}
        inputStyle={{ fontFamily: MONO, fontSize: 13, lineHeight: 20 }}
        placeholder={"Chioma Adebayo, +234 803 999 1122, chioma@mail.com, Wedding guest\nEmeka Okafor, +234 812 555 7788, , Prefers kaftans"}
        helperText={csv.trim() ? `${rows.length} ${rows.length === 1 ? "client" : "clients"} ready to import` : undefined}
      />

      <DialogFooter>
        <Button variant="secondary" onPress={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button onPress={run} loading={busy} disabled={rows.length === 0}>
          {`Import ${rows.length > 0 ? rows.length : ""}`.trim()}
        </Button>
      </DialogFooter>
    </>
  );
}

const styles = StyleSheet.create({
  or: { marginVertical: 16, flexDirection: "row", alignItems: "center", gap: 12 },
  rule: { height: 1, flex: 1, backgroundColor: colors.divider },
});
