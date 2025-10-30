
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { ProcessingMode, AnalysisResult } from '../types';

const getModelForMode = (mode: ProcessingMode): string => {
  switch (mode) {
    case ProcessingMode.FAST:
      return 'gemini-2.5-flash-lite';
    case ProcessingMode.SMART:
      return 'gemini-2.5-flash';
    case ProcessingMode.DEEP_THINK:
      return 'gemini-2.5-pro';
    default:
      return 'gemini-2.5-flash';
  }
};

export const analyzeRepairRequest = async (
  userText: string,
  mode: ProcessingMode
): Promise<AnalysisResult> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const modelName = getModelForMode(mode);

  const config = mode === ProcessingMode.DEEP_THINK 
    ? { thinkingConfig: { thinkingBudget: 32768 } } 
    : {};

  const prompt = `Analise esta solicitação de reparo e extraia as informações estruturadas. Normalise os nomes de marcas e modelos.
Texto do usuário: "${userText}"`;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: modelName,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        ...config,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            marca: {
              type: Type.STRING,
              description: "A marca do dispositivo (ex: Apple, Samsung, Motorola). Se não encontrada, retorne null."
            },
            modelo: {
              type: Type.STRING,
              description: "O modelo específico do dispositivo (ex: iPhone 11, Galaxy S21). Se não encontrado, retorne null."
            },
            servico: {
              type: Type.STRING,
              description: "O serviço solicitado (ex: 'troca de tela', 'troca de bateria'). Se não for claro, retorne 'Reparo Geral'."
            },
            qualidade: {
              type: Type.STRING,
              description: "A qualidade da peça mencionada (ex: NN, WK, WEFIX, INCELL, Nacional). Se não mencionada, retorne 'padrão'."
            }
          },
          required: ["marca", "modelo", "servico", "qualidade"]
        },
      },
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText) as AnalysisResult;

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Não foi possível analisar a solicitação. Verifique sua chave de API e a requisição.");
  }
};
