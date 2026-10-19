// Geradores determinísticos para o modo demonstração. Nada aqui vem da base real.

export function rand(seed: number) {
  let s = (seed * 9301 + 49297) % 233280 || 1
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
export const int = (r: () => number, min: number, max: number) => Math.floor(min + r() * (max - min + 1))
export const amount = (r: () => number, min: number, max: number) => (min + r() * (max - min)).toFixed(2)
export const uuid = (i: number, ns = 0) => `${String(ns).padStart(8, '0')}-0000-4000-8000-${String(i).padStart(12, '0')}`

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDay = (offset: number) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export const isoDateTime = (offset: number, r: () => number) => `${isoDay(offset)}T${pad(int(r, 8, 18))}:${pad(int(r, 0, 59))}:00-03:00`

const digits = (r: () => number, n: number) => Array.from({ length: n }, () => int(r, 0, 9)).join('')
export const cnpj = (r: () => number) => {
  const d = digits(r, 12)
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${digits(r, 2)}`
}
export const cpf = (r: () => number) => {
  const d = digits(r, 9)
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${digits(r, 2)}`
}
export const phone = (r: () => number) => `(85) 9${digits(r, 4)}-${digits(r, 4)}`

export const companies = [
  'Padaria Bom Grão', 'Clínica Vida Plena', 'Restaurante Sabor da Terra', 'Mercadinho Central', 'Lima & Souza Advogados',
  'Academia Movimento', 'Hotel Beira-Mar', 'Café Aroma', 'Pizzaria Forno a Lenha', 'Ótica Visão Clara',
  'Farmácia Bem-Estar', 'Escola Pequeno Saber', 'Auto Peças Rota', 'Studio Fit', 'Bistrô da Praça',
  'Construtora Alicerce', 'Pet Shop Amigo Fiel', 'Livraria Página Nova', 'Sorveteria Polar', 'Hamburgueria Brasa',
]
export const suppliers = [
  'Distribuidora Alfa', 'TechPeças Ltda', 'Energia Nordeste', 'Imobiliária Norte', 'Rede Telecom',
  'Contabilidade Precisa', 'Info Atacado', 'Cabos & Conexões', 'Segurança Total Distribuidora', 'Papelaria Central',
]
export const people = [
  'Ana Ribeiro', 'Bruno Carvalho', 'Carla Mendes', 'Diego Araújo', 'Elisa Martins', 'Felipe Costa',
  'Gabriela Nunes', 'Henrique Lopes', 'Isabela Rocha', 'João Pedro Lima',
]
export const services = [
  'Manutenção de rede', 'Instalação de câmeras', 'Suporte mensal', 'Troca de servidor', 'Configuração Wi-Fi',
  'Visita técnica', 'Cabeamento estruturado', 'Backup em nuvem', 'Formatação de estação', 'Monitoramento 24h',
]
export const products = [
  'Switch 24 portas', 'Roteador dual band', 'Câmera IP 4MP', 'Nobreak 1500VA', 'SSD 480GB', 'Memória 16GB DDR4',
  'Cabo de rede Cat6 (cx)', 'Teclado e mouse sem fio', 'Monitor 24"', 'HD externo 2TB', 'Access point Wi-Fi 6', 'Conector RJ45 (pct)',
]
export const slug = (s: string) => s.normalize('NFD').replace(/[^\w\s]/g, '').trim().toLowerCase().replace(/\s+/g, '.')
