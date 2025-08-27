import { describe, it, expect } from "vitest";
import path from "path";
import fs from "fs";
import { extractText, compareTexts } from "../helpers/compareTxtOrCsv.js";
import { compareDocx } from "../helpers/compareDocx.js";
import { comparePdf } from "../helpers/comparePdf.js";

const uploadDir = path.resolve("uploads");

function getExtension() {
    const files = fs.readdirSync(uploadDir);
    const testFile = files.find(f => f.startsWith("test."));
    if (!testFile) throw new Error("No test file found in uploads/");
    return path.extname(testFile);
}

describe("Universal document comparator", () => {
    const ext = getExtension();

    it(`should compare uploaded test${ext}`, async () => {
        let result;

        switch (ext) {
            case ".csv": {
                const ref = path.resolve("data/csvexample.csv");
                const test = path.resolve("uploads/test.csv");
                const refText = await extractText(ref);
                const testText = await extractText(test);
                result = compareTexts(refText, testText);
                expect(result,"CSV files do not match").toBe(true);
                break;
            }
            case ".docx": {
                const ref = path.resolve("data/docxexample.docx");
                const test = path.resolve("uploads/test.docx");
                result = compareDocx(ref, test);
                expect(result.textEqual,"DOCX files do not match, text not equal").toBe(true);
                expect(result.imagesEqual,"DOCX files do not match, images not equal").toBe(true);
                expect(result.stylesEqual,"DOCX files do not match, styles not equal").toBe(true);
                break;
            }
            case ".pdf": {
                const ref = path.resolve("data/pdfexample.pdf");
                const test = path.resolve("uploads/test.pdf");
                result = await comparePdf(ref, test);
                expect(result.equal,"PDF files do not match").toBe(true);
                break;
            }
            case ".txt": {
                const ref = path.resolve("data/txtexample.txt");
                const test = path.resolve("uploads/test.txt");
                const refText = await extractText(ref);
                const testText = await extractText(test);
                result = compareTexts(refText, testText);
                expect(result,"TXT files do not match").toBe(true);
                break;
            }
            default:
                throw new Error(`Unsupported file type: ${ext}`);
        }
    });
});
