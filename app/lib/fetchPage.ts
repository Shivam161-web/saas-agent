import axios from "axios";

function cleanHtmlToText(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export type FetchPageResult = {
  requestedUrl: string;
  finalUrl: string;
  text: string;
  status: number;
};

export async function fetchPageText(url: string): Promise<FetchPageResult> {
  try {
    const response = await axios.get(url, {
      timeout: 6000,
      maxRedirects: 5,
      validateStatus: () => true,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    const finalUrl =
      (response.request as any)?.res?.responseUrl || url;

    if (response.status >= 400) {
      console.log(`Fetch skipped for ${url} -> status ${response.status}`);
      return {
        requestedUrl: url,
        finalUrl,
        text: "",
        status: response.status,
      };
    }

    const data = response.data;

    if (typeof data !== "string") {
      return {
        requestedUrl: url,
        finalUrl,
        text: "",
        status: response.status,
      };
    }

    const text = cleanHtmlToText(data);

    return {
      requestedUrl: url,
      finalUrl,
      text: text ? text.slice(0, 12000) : "",
      status: response.status,
    };
  } catch (error: any) {
    const message = error?.code || error?.message || "Unknown fetch error";
    console.log(`Fetch failed for ${url} -> ${message}`);
    return {
      requestedUrl: url,
      finalUrl: url,
      text: "",
      status: 0,
    };
  }
}