import AdmZip from "adm-zip";
import { XMLParser } from "fast-xml-parser";
import path from "path";

const parser = new XMLParser({
    ignoreAttributes: false,
    removeNSPrefix: true,
});

function readXmlFromDocx(docxPath, entryName) {
    const zip = new AdmZip(docxPath);
    const entry = zip.getEntry(entryName);
    if (!entry) return null;
    return parser.parse(entry.getData().toString("utf8"));
}

// --- Извлекаем текст ---
function extractTextFromDocx(docxPath) {
    const json = readXmlFromDocx(docxPath, "word/document.xml");
    if (!json) return "";

    const texts = [];
    function walk(node) {
        if (typeof node === "object") {
            for (const key in node) {
                if (key === "t") texts.push(node[key]);
                else walk(node[key]);
            }
        } else if (Array.isArray(node)) {
            node.forEach(walk);
        }
    }
    walk(json);
    return texts.join(" ");
}

// --- Извлекаем список картинок ---
function extractImagesFromDocx(docxPath) {
    const zip = new AdmZip(docxPath);
    return zip
        .getEntries()
        .filter(e => e.entryName.startsWith("word/media/"))
        .map(e => path.basename(e.entryName));
}

// --- Извлекаем стили ---
function extractStylesFromDocx(docxPath) {
    const styles = readXmlFromDocx(docxPath, "word/styles.xml");
    if (!styles) return [];

    const result = [];
    const styleNodes = styles.styles?.style || [];
    (Array.isArray(styleNodes) ? styleNodes : [styleNodes]).forEach(s => {
        result.push({
            styleId: s["@_styleId"],
            name: s.name?.["@_val"],
            font: s.rPr?.rFonts?.["@_ascii"],
            size: s.rPr?.sz?.["@_val"],
            bold: !!s.rPr?.b,
            italic: !!s.rPr?.i,
            color: s.rPr?.color?.["@_val"],
        });
    });

    return result;
}

// --- Сравнение DOCX ---
export function compareDocx(fileA, fileB) {
    const textA = extractTextFromDocx(fileA);
    const textB = extractTextFromDocx(fileB);

    const imgsA = extractImagesFromDocx(fileA);
    const imgsB = extractImagesFromDocx(fileB);

    const stylesA = extractStylesFromDocx(fileA);
    const stylesB = extractStylesFromDocx(fileB);

    return {
        textEqual: textA === textB,
        imagesEqual:
            imgsA.length === imgsB.length && imgsA.every(img => imgsB.includes(img)),
        stylesEqual: JSON.stringify(stylesA) === JSON.stringify(stylesB),
        details: {
            textA,
            textB,
            imgsA,
            imgsB,
            stylesA,
            stylesB,
        },
    };
}
