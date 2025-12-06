
// @ts-nocheck
import * as pdfjsLib from 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs';

// Set worker path for pdf.js
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';

// mammoth is loaded as a global variable from the script tag in index.html
declare const mammoth: any;

export const extractTextFromFile = async (file: File): Promise<string> => {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const mimeType = file.type;

  if (extension === 'txt' || mimeType === 'text/plain') {
    return file.text();
  }

  if (extension === 'pdf' || mimeType === 'application/pdf') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (event) => {
        if (!event.target?.result) {
          return reject(new Error("Failed to read file"));
        }
        try {
          const pdf = await pdfjsLib.getDocument(event.target.result).promise;
          let text = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            text += content.items.map((item) => item.str).join(' ');
            text += '\n'; // Add newline between pages
          }
          resolve(text);
        } catch (error) {
          console.error("PDF parsing error:", error);
          reject(new Error("Could not parse PDF file. It may be corrupted or protected."));
        }
      };
      reader.onerror = () => reject(new Error("Error reading file."));
      reader.readAsArrayBuffer(file);
    });
  }
  
  if (extension === 'docx' || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
     return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (event) => {
         if (!event.target?.result) {
          return reject(new Error("Failed to read file"));
        }
        try {
            const result = await mammoth.extractRawText({ arrayBuffer: event.target.result });
            resolve(result.value);
        } catch (error) {
            console.error("DOCX parsing error:", error);
            reject(new Error("Could not parse DOCX file. It might be corrupted."));
        }
      };
      reader.onerror = () => reject(new Error("Error reading file."));
      reader.readAsArrayBuffer(file);
     });
  }

  throw new Error(`Unsupported file type: .${extension}. Please upload a PDF, DOCX, or TXT file.`);
};
