
import React, { useState, useCallback } from 'react';
import jsPDF from 'jspdf';
import { ProcessingMode, Quote, AnalysisResult } from './types';
import { analyzeRepairRequest } from './services/geminiService';
import { priceTables } from './data/mockDB';

// --- HELPER FUNCTIONS ---

const parsePrice = (priceString: string | null | undefined): number | null => {
  if (!priceString) return null;
  const cleanedString = priceString.replace(/[^0-9,]/g, '').replace(',', '.');
  const price = parseFloat(cleanedString);
  return isNaN(price) ? null : price;
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

const calcularMaoDeObra = (qualidade: string): number => {
  const qualityUpper = qualidade.toUpperCase();
  if (qualityUpper === 'WEFIX') return 250.00;
  if (['NN', 'WK', 'INCELL', 'NACIONAL', 'PADRÃO'].includes(qualityUpper)) return 150.00;
  return 150.00; // Default
};

const getQualityColumn = (quality: string): keyof typeof priceTables[string][0] => {
    const q = quality.toLowerCase();
    if (q === 'nn' || q === 'nn china') return 'nn_china';
    if (q === 'wk') return 'wk';
    if (q === 'wefix') return 'wefix';
    if (q === 'nacional') return 'nacional';
    if (q === 'incell') return 'incell';
    return 'nn_china'; // Default fallback
};


// --- SVG ICONS ---

const LogoIcon: React.FC = () => (
  <svg className="w-8 h-8 text-blue-500" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 8V6.5C12 4.567 10.433 3 8.5 3S5 4.567 5 6.5V8H4C3.44772 8 3 8.44772 3 9V19C3 19.5523 3.44772 20 4 20H12M12 8H20C20.5523 8 21 8.44772 21 9V14C21 14.5523 20.5523 15 20 15H17M12 8H13.5M16 12H18M7 11H10M7 14H10M15 18L17 20L21 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const PDFIcon: React.FC = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 2a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V8.414a1 1 0 00-.293-.707l-4.414-4.414A1 1 0 0011.586 3H4zm3 1a1 1 0 00-1 1v.5a.5.5 0 00.5.5h4a.5.5 0 00.5-.5V4a1 1 0 00-1-1H7zm5 1.5a.5.5 0 01.5.5v1a.5.5 0 01-.5.5h-4a.5.5 0 01-.5-.5v-1a.5.5 0 01.5-.5h4zM7.5 9a.5.5 0 000 1h5a.5.5 0 000-1h-5z" clipRule="evenodd" /></svg>;
const WhatsAppIcon: React.FC = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path d="M10.894 2.553a1 1 0 00-1.789 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>;
const SparklesIcon: React.FC = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5 2a1 1 0 00-1 1v1.5a.5.5 0 00.5.5h1a.5.5 0 00.5-.5V3a1 1 0 00-1-1H5zM10 2a1 1 0 00-1 1v1.5a.5.5 0 00.5.5h1a.5.5 0 00.5-.5V3a1 1 0 00-1-1h-1zM15 2a1 1 0 00-1 1v1.5a.5.5 0 00.5.5h1a.5.5 0 00.5-.5V3a1 1 0 00-1-1h-1zM5 7a1 1 0 00-1 1v1.5a.5.5 0 00.5.5h1a.5.5 0 00.5-.5V8a1 1 0 00-1-1H5zM10 7a1 1 0 00-1 1v1.5a.5.5 0 00.5.5h1a.5.5 0 00.5-.5V8a1 1 0 00-1-1h-1zM15 7a1 1 0 00-1 1v1.5a.5.5 0 00.5.5h1a.5.5 0 00.5-.5V8a1 1 0 00-1-1h-1zM5 12a1 1 0 00-1 1v1.5a.5.5 0 00.5.5h1a.5.5 0 00.5-.5V13a1 1 0 00-1-1H5zM10 12a1 1 0 00-1 1v1.5a.5.5 0 00.5.5h1a.5.5 0 00.5-.5V13a1 1 0 00-1-1h-1zM15 12a1 1 0 00-1 1v1.5a.5.5 0 00.5.5h1a.5.5 0 00.5-.5V13a1 1 0 00-1-1h-1z" clipRule="evenodd" /></svg>;
const LoadingSpinner: React.FC = () => <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>;

// --- UI COMPONENTS ---

interface ModeSelectorProps {
  selectedMode: ProcessingMode;
  onSelectMode: (mode: ProcessingMode) => void;
}
const ModeSelector: React.FC<ModeSelectorProps> = ({ selectedMode, onSelectMode }) => {
  const modes = [
    { id: ProcessingMode.FAST, label: 'Rápido', description: 'gemini-2.5-flash-lite' },
    { id: ProcessingMode.SMART, label: 'Inteligente', description: 'gemini-2.5-flash' },
    { id: ProcessingMode.DEEP_THINK, label: 'Análise Profunda', description: 'gemini-2.5-pro' },
  ];
  return (
    <div className="flex flex-col sm:flex-row justify-center space-y-2 sm:space-y-0 sm:space-x-2 w-full">
      {modes.map(mode => (
        <button
          key={mode.id}
          onClick={() => onSelectMode(mode.id)}
          className={`w-full text-left p-3 border rounded-lg transition-all duration-200 ${
            selectedMode === mode.id 
            ? 'bg-blue-600 text-white border-blue-700 shadow-md' 
            : 'bg-white dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'
          }`}
        >
          <div className="font-semibold">{mode.label}</div>
          <div className="text-xs opacity-80">{mode.description}</div>
        </button>
      ))}
    </div>
  );
};

interface QuoteResultCardProps {
  quote: Quote;
}
const QuoteResultCard: React.FC<QuoteResultCardProps> = ({ quote }) => {
  
  const generatePDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Orçamento Gerado - WeFixCell", 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100);
    
    doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, 14, 32);
    doc.line(14, 35, 196, 35);

    doc.setFontSize(12);
    doc.text(`Dispositivo: ${quote.device}`, 14, 45);
    doc.text(`Serviço: ${quote.service}`, 14, 52);
    doc.text(`Qualidade da Peça: ${quote.quality}`, 14, 59);

    doc.line(14, 70, 196, 70);
    
    doc.text(`Valor da Peça: ${formatCurrency(quote.partPrice)}`, 14, 80);
    doc.text(`Mão de Obra: ${formatCurrency(quote.laborCost)}`, 14, 87);

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text(`TOTAL: ${formatCurrency(quote.total)}`, 14, 100);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Orçamento válido por 7 dias.", 14, 110);

    doc.save(`orcamento-${quote.device.replace(/ /g, '_')}.pdf`);
  };

  const sendWhatsApp = () => {
    const message = `
🔧 *Orçamento WeFixCell*

📱 *Aparelho:* ${quote.device}
🛠️ *Serviço:* ${quote.service} (Qualidade: ${quote.quality})

💰 *Valor Total:* ${formatCurrency(quote.total)}
├ Peça: ${formatCurrency(quote.partPrice)}
└ Mão de obra: ${formatCurrency(quote.laborCost)}

✅ Orçamento válido por 7 dias.
    `;
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${encodedMessage}`);
  };

  return (
    <div className="w-full max-w-2xl bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8 animate-fade-in-up">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">💰 Orçamento Gerado</h2>
      <div className="space-y-4 mt-6 text-gray-600 dark:text-gray-300">
        <div className="flex justify-between items-center"><span className="font-medium text-gray-700 dark:text-gray-200">Dispositivo:</span><span>{quote.device}</span></div>
        <div className="flex justify-between items-center"><span className="font-medium text-gray-700 dark:text-gray-200">Serviço:</span><span>{quote.service}</span></div>
        <div className="flex justify-between items-center"><span className="font-medium text-gray-700 dark:text-gray-200">Qualidade:</span><span>{quote.quality}</span></div>
      </div>
      <hr className="my-6 border-gray-200 dark:border-gray-700" />
      <div className="space-y-4">
        <div className="flex justify-between items-center text-lg"><span className="text-gray-600 dark:text-gray-300">🔧 Peça:</span><span className="font-medium">{formatCurrency(quote.partPrice)}</span></div>
        <div className="flex justify-between items-center text-lg"><span className="text-gray-600 dark:text-gray-300">👨‍🔧 Mão de Obra:</span><span className="font-medium">{formatCurrency(quote.laborCost)}</span></div>
        <hr className="my-4 border-dashed border-gray-300 dark:border-gray-600" />
        <div className="flex justify-between items-center text-2xl font-bold text-gray-900 dark:text-white">
          <span>💵 TOTAL:</span>
          <span>{formatCurrency(quote.total)}</span>
        </div>
      </div>
      <div className="mt-8 flex flex-col sm:flex-row gap-3">
        <button onClick={generatePDF} className="w-full flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50 transition-colors duration-200"><PDFIcon /> Baixar PDF</button>
        <button onClick={sendWhatsApp} className="w-full flex items-center justify-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 transition-colors duration-200"><WhatsAppIcon /> Enviar WhatsApp</button>
      </div>
    </div>
  );
};


// --- MAIN APP COMPONENT ---

export default function App() {
  const [userInput, setUserInput] = useState<string>('trocar tela iphone 11 qualidade wk');
  const [mode, setMode] = useState<ProcessingMode>(ProcessingMode.SMART);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleGenerateQuote = useCallback(async () => {
    if (!userInput.trim()) {
      setError('Por favor, descreva o problema.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setQuote(null);

    try {
      const analysis: AnalysisResult = await analyzeRepairRequest(userInput, mode);

      if (!analysis.marca || !analysis.modelo || !analysis.servico) {
        throw new Error("Não foi possível identificar o aparelho ou serviço. Tente ser mais específico.");
      }

      const brandKey = analysis.marca.toLowerCase();
      const priceTable = priceTables[brandKey];
      if (!priceTable) {
        throw new Error(`Marca '${analysis.marca}' não encontrada em nossa base de dados.`);
      }

      const modelData = priceTable.find(item => item.modelo.toLowerCase() === analysis.modelo.toLowerCase());
      if (!modelData) {
        throw new Error(`Modelo '${analysis.modelo}' não encontrado para a marca '${analysis.marca}'.`);
      }

      const qualityKey = getQualityColumn(analysis.qualidade || 'padrão');
      
      const partPriceString = modelData[qualityKey];
      if (!partPriceString) {
          throw new Error(`Qualidade '${analysis.qualidade}' não disponível para ${analysis.modelo}.`);
      }

      const partPrice = parsePrice(partPriceString);
      if (partPrice === null) {
        throw new Error(`Preço não encontrado para a qualidade '${analysis.qualidade}'.`);
      }
      
      const laborCost = calcularMaoDeObra(analysis.qualidade || 'padrão');
      const total = partPrice + laborCost;

      setQuote({
        device: `${analysis.marca} ${analysis.modelo}`,
        service: analysis.servico,
        quality: (analysis.qualidade || 'Padrão').toUpperCase(),
        partPrice,
        laborCost,
        total,
      });

    } catch (e: any) {
      setError(e.message || 'Ocorreu um erro desconhecido.');
    } finally {
      setIsLoading(false);
    }
  }, [userInput, mode]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <header className="flex items-center space-x-3 mb-6">
        <LogoIcon />
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 dark:text-white">Gerador de Orçamentos IA</h1>
      </header>

      <main className="w-full max-w-2xl flex flex-col items-center space-y-6">
        <p className="text-center text-gray-600 dark:text-gray-300">
          Descreva o problema do dispositivo para gerar um orçamento instantaneamente.
        </p>

        <div className="w-full p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg space-y-6">
            <ModeSelector selectedMode={mode} onSelectMode={setMode} />
            
            <div>
              <label htmlFor="problem-description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Descrição do Problema</label>
              <textarea
                id="problem-description"
                rows={4}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="Ex: trocar tela Samsung Galaxy S21 qualidade WK"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <button
              onClick={handleGenerateQuote}
              disabled={isLoading}
              className="w-full flex items-center justify-center text-lg font-semibold py-3 px-6 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 transition-all duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed"
            >
              {isLoading ? <LoadingSpinner /> : <><SparklesIcon /> Gerar Orçamento</>}
            </button>
        </div>

        {error && (
          <div className="w-full max-w-2xl bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md" role="alert">
            <p className="font-bold">Erro</p>
            <p>{error}</p>
          </div>
        )}
        
        {quote && <QuoteResultCard quote={quote} />}

      </main>
      <footer className="mt-10 text-center text-sm text-gray-500 dark:text-gray-400">
        <p>&copy; {new Date().getFullYear()} WeFixCell Orçamentos. Powered by Gemini AI.</p>
      </footer>
    </div>
  );
}
