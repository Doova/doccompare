import PdfConverter from "pdf-poppler";
import fs from "fs";
import path from "path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import pdfPoppler from "pdf-poppler";

async function pdfToPng(pdfPath, outputDir) {
    const opts = {
        format: 'png',
        out_dir: outputDir,
        out_prefix: path.basename(pdfPath, path.extname(pdfPath)),
        page: null, // все страницы
        scale: 1024
    };

    // Правильный вызов: первый параметр - путь к файлу, второй - опции
    await pdfPoppler.convert(pdfPath, opts);

    return fs
        .readdirSync(outputDir)
        .filter(f => f.endsWith(".png"))
        .map(f => path.join(outputDir, f));
}

export async function comparePdf(fileA, fileB) {
    const tmpA = path.join("tmp", "pdfA");
    const tmpB = path.join("tmp", "pdfB");
    fs.mkdirSync(tmpA, { recursive: true });
    fs.mkdirSync(tmpB, { recursive: true });

    const pagesA = await pdfToPng(fileA, tmpA);
    const pagesB = await pdfToPng(fileB, tmpB);

    if (pagesA.length !== pagesB.length) {
        return { equal: false, reason: "Different number of pages" };
    }

    let allEqual = true;
    const diffs = [];

    for (let i = 0; i < pagesA.length; i++) {
        const imgA = PNG.sync.read(fs.readFileSync(pagesA[i]));
        const imgB = PNG.sync.read(fs.readFileSync(pagesB[i]));

        if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
            allEqual = false;
            diffs.push({ page: i + 1, reason: "Different size" });
            continue;
        }

        const diff = new PNG({ width: imgA.width, height: imgA.height });
        const mismatched = pixelmatch(
            imgA.data,
            imgB.data,
            diff.data,
            imgA.width,
            imgA.height,
            { threshold: 0.1 }
        );

        if (mismatched > 0) {
            allEqual = false;
            diffs.push({ page: i + 1, mismatched });
        }
    }

    return { equal: allEqual, diffs };
}
