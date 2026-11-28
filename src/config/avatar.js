// CONFIG · opções do avatar do jogador.

export const avatar = {
  shirts: ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#8338ec', '#ffbe0b', '#06d6a0', '#ff70a6', '#6b3e26'],
  hairColors: ['#2b1d14', '#3b2a1e', '#6b4226', '#8a6a45', '#d4a373', '#f1d18a', '#c1121f', '#1d3557'],
  glassesColors: ['#2b3a67', '#222222', '#c1121f', '#8338ec'],
  // Penteados iniciais; outros desbloqueiam-se na barbearia do Pai (fase 3).
  hairStyles: [
    { id: 'curto', label: 'Curto' },
    { id: 'espetado', label: 'Espetado' },
    { id: 'comprido', label: 'Comprido' },
    { id: 'careca', label: 'Careca' },
    { id: 'franja', label: 'Franja' },
    { id: 'despenteado', label: 'Despenteado' },
    // Cortes malucos da barbearia do Pai: desbloqueiam quando o Pai os faz.
    { id: 'moicano', label: 'Moicano', crazy: true },
    { id: 'tigela', label: 'Tigela', crazy: true },
    { id: 'carecaBrilhante', label: 'Careca brilhante', crazy: true },
    { id: 'crista', label: 'Crista colorida', crazy: true },
    { id: 'algodao', label: 'Algodão-doce', crazy: true },
  ],
  crazyHairMinutes: 5,   // quanto tempo o corte maluco fica no avatar
  // Chapéus iniciais + exclusivos dos rebirths (rebirth: true -> só com rebirth).
  hats: [
    { id: 'nenhum', label: 'Nenhum' },
    { id: 'bone', label: 'Boné' },
    { id: 'gorro', label: 'Gorro' },
    { id: 'coroa', label: 'Coroa', rebirth: true },
    { id: 'cartola', label: 'Cartola', rebirth: true },
    { id: 'pirata', label: 'Chapéu de pirata', rebirth: true },
    { id: 'viking', label: 'Capacete viking', rebirth: true },
    { id: 'mago', label: 'Chapéu de mago', rebirth: true },
    { id: 'astronauta', label: 'Capacete de astronauta', rebirth: true },
    { id: 'aureola', label: 'Auréola', rebirth: true },
    // À venda na Loja (cosméticos; shop = preço)
    { id: 'cowboy', label: 'Chapéu de cowboy', shop: 150000, icon: '🤠' },
    { id: 'chef', label: 'Chapéu de chef', shop: 1500000, icon: '👨‍🍳' },
    { id: 'orelhasGato', label: 'Orelhas de gato', shop: 6000000, icon: '🐱' },
    { id: 'helice', label: 'Boné com hélice', shop: 30000000, icon: '🚁' },
  ],
  // Cores de camisola extra, à venda na Loja
  shopShirts: [
    { color: '#111111', label: 'Preto ninja', price: 50000 },
    { color: '#ffffff', label: 'Branco', price: 50000 },
    { color: '#c9a227', label: 'Dourado', price: 20000000 },
    { color: '#00d1ff', label: 'Ciano néon', price: 500000 },
  ],
  skin: '#f2c6a0',
  pants: '#2b2d42',
};

export const profiles = [
  // Aspeto de início, parecido com cada um (fotos de 17/12/2024); o Aspeto deixa mudar tudo.
  { id: 'pedro', name: 'Pedro', age: 11, defaultShirt: '#e63946',
    avatar: { hair: 'despenteado', hairColor: '#8a6a45', glasses: '#2b3a67' } },             // camisola vermelha, óculos redondos azuis
  { id: 'joao',  name: 'João',  age: 7,  defaultShirt: '#6b3e26',
    avatar: { hair: 'franja', hairColor: '#3b2a1e', glasses: null, collar: '#f4d35e' } },     // camisola castanha com gola amarela
];
