const SERVER_URL = "http://10.0.2.2:8000/classify";

export async function recognizeFood(imageBase64: string, timeout = 10000) {
  try {
    console.log("Отправляю запрос к локальному серверу...");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    const dataUri = imageBase64.startsWith("data:")
      ? imageBase64
      : `data:image/jpeg;base64,${imageBase64}`;

    const formData = new FormData();
    formData.append("file", {
      uri: dataUri,
      name: "food.jpg",
      type: "image/jpeg",
    } as any);

    const response = await fetch(SERVER_URL, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });

    clearTimeout(timer);

    console.log("HTTP статус:", response.status);

    const text = await response.text();
    console.log("Ответ сервера (raw):", text);

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status} ${response.statusText}`);
    }

    const result = JSON.parse(text);
    console.log("Распознанные блюда:", result);
    return result;
  } catch (err: any) {
    if (err.name === "AbortError") {
      console.warn("Запрос к серверу превысил время ожидания");
    } else {
      console.error("Ошибка:", err);
    }
    return [];
  }
}