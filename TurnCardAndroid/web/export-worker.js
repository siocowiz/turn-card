// A short-lived worker keeps layout and font processing off the UI thread.
importScripts('/fontkit.umd.min.js', '/pdf-lib.min.js', '/pdf.js');
self.onmessage = async ({ data }) => {
  try {
    self.postMessage({ blob: await renderPDF(data) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
