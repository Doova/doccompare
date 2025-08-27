import fs from "fs";
import path from "path";
import { parse } from "csv-parse/sync";

export async function extractText(filePath) {
    const ext = path.extname(filePath).toLowerCase();

    if (!fs.existsSync(filePath)) {
        throw new Error(`Файл не найден: ${filePath}`);
    }

    const content = fs.readFileSync(filePath, "utf8");

    if (ext === ".csv") {
        const records = parse(content, {
            columns: false,
            skip_empty_lines: false,
        });
        return records.map(row => row.join(",")).join("\n");
    } else if (ext === ".txt") {
        return content;
    }
}

export function compareTexts(refText, testText) {
    return refText === testText;
}
