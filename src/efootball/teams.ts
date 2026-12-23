import { CompetitionId, LeagueId, TeamData } from './types';

function mk(
  name: string,
  arabicName: string,
  shortName: string,
  rating: number,
  league: LeagueId,
  manager: string,
  managerAr: string,
  crestStyle: TeamData['crestStyle'],
  primaryColor: number,
  secondaryColor: number,
  shortsColor: number,
  socksColor: number,
  accentHex: string,
  secondaryHex: string,
  pattern: TeamData['pattern'],
  players: string[]
): TeamData {
  return {
    name, arabicName, shortName, rating, league, manager, managerAr, crestStyle,
    primaryColor, secondaryColor, shortsColor, socksColor, accentHex, secondaryHex, pattern, players,
  };
}

export const TEAMS: Record<string, TeamData> = {
  // === LA LIGA (20 Clubs) ===
  'Real Madrid': mk('Real Madrid', 'ريال مدريد', 'RMA', 94, 'laliga', 'X. Alonso', 'ألونسو', 'circle', 0xf8f9fa, 0xd4af37, 0xf1f5f9, 0xf8f9fa, '#F8F9FA', '#D4AF37', 'solid', ['Courtois', 'Arnold', 'Militao', 'Huijsen', 'Carreras', 'Tchouameni', 'Valverde', 'Bellingham', 'Guler', 'Vinicius', 'Mbappe']),
  'Barcelona': mk('Barcelona', 'برشلونة', 'FCB', 93, 'laliga', 'H. Flick', 'فليك', 'shield', 0x004d98, 0xa50044, 0x003366, 0x004d98, '#A50044', '#004D98', 'stripes', ['J Garcia', 'Kounde', 'Cubarsi', 'I Martinez', 'Balde', 'Pedri', 'De Jong', 'Olmo', 'L Yamal', 'Lewandowski', 'Rashford']),
  'Atletico': mk('Atletico', 'أتلتيكو مدريد', 'ATM', 89, 'laliga', 'D. Simeone', 'سيميوني', 'shield', 0xdc1e1e, 0xffffff, 0x1b367d, 0xdc1e1e, '#DC1E1E', '#FFFFFF', 'stripes', ['Oblak', 'Llorente', 'Gimenez', 'Le Normand', 'Galan', 'Barrios', 'Cardoso', 'Nico G', 'Baena', 'Alvarez', 'Sorloth']),
  'Villarreal': mk('Villarreal', 'فياريال', 'VIL', 85, 'laliga', 'Marcelino', 'مارسيلينو', 'circle', 0xffd200, 0x005187, 0xffd200, 0xffd200, '#FFD200', '#005187', 'solid', ['Junior', 'Mourino', 'Foyth', 'Veiga', 'Cardona', 'Parejo', 'Comesana', 'Buchanan', 'Pepe', 'Mikautadze', 'Eyong']),
  'Real Betis': mk('Real Betis', 'ريال بيتيس', 'BET', 85, 'laliga', 'M. Pellegrini', 'بيليغريني', 'diamond', 0x009650, 0xffffff, 0xffffff, 0x009650, '#009650', '#FFFFFF', 'stripes', ['Valles', 'Sabaly', 'Nathan', 'Bartra', 'Firpo', 'Lo Celso', 'Altimira', 'Antony', 'Isco', 'Abde', 'Bakambu']),
  'Athletic Bilbao': mk('Athletic Bilbao', 'أتلتيك بيلباو', 'ATH', 85, 'laliga', 'E. Valverde', 'فالفيردي', 'shield', 0xdc1e1e, 0xffffff, 0x18181b, 0x18181b, '#DC1E1E', '#18181B', 'stripes', ['Simon', 'De Marcos', 'Vivian', 'Paredes', 'Boiro', 'Jauregizar', 'Vesga', 'Nico W', 'Sancet', 'Inaki W', 'Guruzeta']),
  'Real Sociedad': mk('Real Sociedad', 'ريال سوسيداد', 'RSO', 84, 'laliga', 'Imanol', 'إيمانول', 'circle', 0x0064c8, 0xffffff, 0xffffff, 0x0064c8, '#0064C8', '#FFFFFF', 'stripes', ['Remiro', 'Aramburu', 'Zubeldia', 'Caleta', 'Munoz', 'Gorrotxa', 'Turrientes', 'Kubo', 'Oyarzabal', 'Barrenetxea', 'Oskarsson']),
  'Celta Vigo': mk('Celta Vigo', 'سيلتا فيغو', 'CEL', 83, 'laliga', 'C. Giraldez', 'خيرالديز', 'shield', 0x78b4ff, 0xffffff, 0xffffff, 0x78b4ff, '#78B4FF', '#A51D3D', 'solid', ['Radu', 'J Rodriguez', 'Starfelt', 'Alonso', 'Carreira', 'Moriba', 'Beltran', 'Mingueza', 'Aspas', 'Swedberg', 'Iglesias']),
  'Sevilla': mk('Sevilla', 'إشبيلية', 'SEV', 82, 'laliga', 'G. Pimienta', 'بيمينتا', 'shield', 0xffffff, 0xc80000, 0xffffff, 0x1e293b, '#C80000', '#FFFFFF', 'sash', ['Nyland', 'Carmona', 'Marcao', 'Salas', 'Suazo', 'Agoume', 'Sow', 'Sanchez', 'Lukebakio', 'Romero', 'Adams']),
  'Rayo Vallecano': mk('Rayo Vallecano', 'رايو فاييكانو', 'RAY', 82, 'laliga', 'I. Perez', 'بيريز', 'shield', 0xf8fafc, 0xdc2626, 0xf8fafc, 0xf8fafc, '#DC2626', '#F8FAFC', 'sash', ['Batalla', 'Ratiu', 'Lejeune', 'Ciss', 'Chavarria', 'Lopez', 'Valentin', 'Garcia', 'Palazon', 'De Frutos', 'Diaz']),
  'Getafe': mk('Getafe', 'خيتافي', 'GET', 81, 'laliga', 'J. Bordalas', 'بوردالاس', 'circle', 0x0050b4, 0x60a5fa, 0x0050b4, 0x0050b4, '#0050B4', '#60A5FA', 'solid', ['Soria', 'Iglesias', 'Djene', 'Duarte', 'Rico', 'Milla', 'Arambarri', 'Martin', 'Mayoral', 'Liso', 'Sancris']),
  'Osasuna': mk('Osasuna', 'أوساسونا', 'OSA', 81, 'laliga', 'V. Moreno', 'مورينو', 'shield', 0xb91c1c, 0x0f2557, 0x0f2557, 0x0f2557, '#B91C1C', '#0F2557', 'solid', ['Herrera', 'Rosier', 'Boyomo', 'Catena', 'Brevtones', 'Torro', 'Moncayola', 'Oroz', 'Garcia', 'Budimir', 'Benito']),
  'Valencia': mk('Valencia', 'فالنسيا', 'VCF', 81, 'laliga', 'C. Corberan', 'كوربيران', 'shield', 0xf8fafc, 0x18181b, 0x18181b, 0xf8fafc, '#F97316', '#18181B', 'solid', ['Agirrezabala', 'Foulquier', 'Tarrega', 'Copete', 'Gaya', 'Pepelu', 'Guerra', 'Lopez', 'Raba', 'Hugo Duro', 'Danjuma']),
  'Espanyol': mk('Espanyol', 'إسبانيول', 'ESP', 81, 'laliga', 'M. Gonzalez', 'غونزاليس', 'circle', 0x0064c8, 0xffffff, 0x0064c8, 0x0064c8, '#0064C8', '#FFFFFF', 'stripes', ['Dmitrovic', 'El Hilali', 'Cabrera', 'Calero', 'Romero', 'Lozano', 'Gonzalez', 'Milla', 'Dolman', 'Puado', 'Fernandez']),
  'Mallorca': mk('Mallorca', 'مايوركا', 'MLL', 80, 'laliga', 'J. Arrasate', 'أراساتي', 'shield', 0xdc1e1e, 0x18181b, 0x18181b, 0x18181b, '#DC1E1E', '#18181B', 'solid', ['Greif', 'Maffeo', 'Valjent', 'Raillo', 'Mojica', 'Costa', 'Morlanes', 'Darder', 'Torre', 'Muriqi', 'Prats']),
  'Girona': mk('Girona', 'جيرونا', 'GIR', 80, 'laliga', 'Michel', 'ميشيل', 'circle', 0xdc1e1e, 0xffffff, 0xdc1e1e, 0xdc1e1e, '#DC1E1E', '#FFFFFF', 'stripes', ['Gazzaniga', 'A Martinez', 'Blind', 'Krejci', 'Rincon', 'Witsel', 'Martin', 'Tsygankov', 'Vanat', 'Stuani', 'Lemar']),
  'Elche': mk('Elche', 'إلتشي', 'ELC', 80, 'laliga', 'E. Sarabia', 'سارابيا', 'shield', 0xf8fafc, 0x009650, 0xf8fafc, 0x009650, '#009650', '#F8FAFC', 'hoops', ['Dituro', 'Nunez', 'Affengruber', 'Bigas', 'Chust', 'Febas', 'Aguado', 'Neto', 'Valera', 'Mourad', 'Alvaro']),
  'Alaves': mk('Alaves', 'ألافيس', 'ALA', 79, 'laliga', 'E. Coudet', 'كوديت', 'banner', 0x0050b4, 0xffffff, 0x0050b4, 0xffffff, '#0050B4', '#FFFFFF', 'stripes', ['Sivera', 'Tenaglia', 'Garcas', 'Abqar', 'Otto', 'Guevara', 'Blanco', 'Ibanez', 'Vicente', 'Boyomo', 'Martinez']),
  'Levante': mk('Levante', 'ليفانتي', 'LEV', 79, 'laliga', 'J. Calero', 'كاليرو', 'shield', 0x960050, 0x0b3b75, 0x0b3b75, 0x960050, '#960050', '#0B3B75', 'stripes', ['Ryan', 'Sanchez', 'De la Fuente', 'Elgezabal', 'Pampin', 'Vencedor', 'Olasagasti', 'Toljan', 'Morales', 'Romero', 'Etta']),
  'Real Oviedo': mk('Real Oviedo', 'ريال أوفييدو', 'OVI', 78, 'laliga', 'J. Calleja', 'كاييخا', 'shield', 0x0050b4, 0xffffff, 0xffffff, 0x0050b4, '#0050B4', '#EAB308', 'solid', ['Escandell', 'Rahim', 'Calvo', 'Carmichael', 'Bailly', 'Colombatto', 'Sibo', 'Cazorla', 'Chaira', 'Rondon', 'Vinas']),

  // === PREMIER LEAGUE (6 Clubs) ===
  'Man City': mk('Man City', 'مانشستر سيتي', 'MCI', 93, 'epl', 'P. Guardiola', 'غوارديولا', 'circle', 0x6cabdd, 0xffffff, 0xffffff, 0x6cabdd, '#6CABDD', '#1C2C5B', 'solid', ['Ederson', 'Khusanov', 'Dias', 'Gvardiol', 'Ait-Nouri', 'Rodri', 'Reijnders', 'Cherki', 'Foden', 'Marmoush', 'Haaland']),
  'Liverpool': mk('Liverpool', 'ليفربول', 'LIV', 93, 'epl', 'A. Slot', 'سلوت', 'shield', 0xc8102e, 0xf6eb61, 0xc8102e, 0xc8102e, '#C8102E', '#F6EB61', 'solid', ['Alisson', 'Frimpong', 'Van Dijk', 'Konate', 'Kerkez', 'Mac Allister', 'Wirtz', 'Gravenberch', 'M Salah', 'Gakpo', 'Isak']),
  'Arsenal': mk('Arsenal', 'أرسنال', 'ARS', 92, 'epl', 'M. Arteta', 'أرتيتا', 'shield', 0xef0107, 0xffffff, 0xffffff, 0xef0107, '#EF0107', '#063672', 'solid', ['Raya', 'White', 'Saliba', 'Gabriel', 'Timber', 'Zubimendi', 'Rice', 'Odegaard', 'Saka', 'Martinelli', 'Gyokeres']),
  'Chelsea': mk('Chelsea', 'تشيلسي', 'CHE', 89, 'epl', 'E. Maresca', 'ماريسكا', 'circle', 0x034694, 0xffffff, 0x034694, 0xffffff, '#034694', '#DBA111', 'solid', ['Sanchez', 'James', 'Fofana', 'Colwill', 'Cucurella', 'Caicedo', 'Enzo', 'Palmer', 'Estevao', 'Neto', 'J Pedro']),
  'Man Utd': mk('Man Utd', 'مانشستر يونايتد', 'MUN', 88, 'epl', 'R. Amorim', 'أموريم', 'shield', 0xda291c, 0xfbe122, 0x18181b, 0x18181b, '#DA291C', '#FBE122', 'solid', ['Onana', 'Mazraoui', 'De Ligt', 'Yoro', 'Dalot', 'Ugarte', 'Mainoo', 'Fernandes', 'Mbeumo', 'Cunha', 'Hojlund']),
  'Tottenham': mk('Tottenham', 'توتنهام', 'TOT', 86, 'epl', 'A. Postecoglou', 'بوستيكوغلو', 'diamond', 0xf8fafc, 0x132257, 0x132257, 0xf8fafc, '#F8FAFC', '#132257', 'solid', ['Vicario', 'Porro', 'Romero', 'Van de Ven', 'Udogie', 'Bissouma', 'Bentancur', 'Maddison', 'Kulusevski', 'Son', 'Solanke']),

  // === EGYPTIAN LEAGUE & CAF (4 Clubs) ===
  'Al Ahly': mk('Al Ahly', 'الأهلي المصري', 'AHL', 87, 'egypt', 'M. Koller', 'مارسيل كولر', 'shield', 0xd91023, 0xffd900, 0xf8fafc, 0xd91023, '#D91023', '#FFD900', 'solid', ['El Shenawy', 'Hany', 'Ibrahim', 'Rabia', 'Maaloul', 'Ateya', 'Emam Ashour', 'Afsha', 'Zizo', 'El Shahat', 'Abou Ali']),
  'Zamalek': mk('Zamalek', 'الزمالك', 'ZAM', 84, 'egypt', 'J. Gomez', 'جوميز', 'circle', 0xffffff, 0xe31b23, 0xffffff, 0xffffff, '#FFFFFF', '#E31B23', 'hoops', ['Awad', 'Mathlouthi', 'El Wensh', 'Abdelmaguid', 'Fatouh', 'Dunga', 'Shehata', 'El Said', 'Shikabala', 'Mostafa', 'Nasser']),
  'Pyramids': mk('Pyramids', 'بيراميدز', 'PYR', 83, 'egypt', 'K. Jurcic', 'يورتشيتش', 'diamond', 0x0b1f5e, 0x38bdf8, 0x0b1f5e, 0x0b1f5e, '#0B1F5E', '#38BDF8', 'solid', ['El Shenawy', 'Chibi', 'Gabir', 'Samy', 'Hamdy', 'Toure', 'Lasheen', 'El Karti', 'Ramadan', 'Mayele', 'Fathi']),
  'Al Masry': mk('Al Masry', 'المصري البورسعيدي', 'MAS', 79, 'egypt', 'A. Maher', 'علي ماهر', 'shield', 0x008751, 0xffffff, 0xffffff, 0x008751, '#008751', '#FFFFFF', 'solid', ['Gad', 'Eid', 'Beker', 'Debes', 'Saad', 'Emeka', 'Makhlouf', 'Deghmoum', 'Gaber', 'Mohsen', 'Amutu']),

  // === SAUDI PRO LEAGUE & AFC (4 Clubs) ===
  'Al Hilal': mk('Al Hilal', 'الهلال السعودي', 'HIL', 89, 'saudi', 'J. Jesus', 'خورخي جيسوس', 'shield', 0x0052a5, 0xffffff, 0x0052a5, 0x0052a5, '#0052A5', '#FFFFFF', 'solid', ['Bono', 'Cancelo', 'Koulibaly', 'Al Bulayhi', 'Lodi', 'Neves', 'Milinkovic', 'Salem', 'Malcom', 'Leonardo', 'Mitrovic']),
  'Al Nassr': mk('Al Nassr', 'النصر السعودي', 'NAS', 88, 'saudi', 'S. Pioli', 'بيولي', 'circle', 0xffd200, 0x0033a0, 0x0033a0, 0xffd200, '#FFD200', '#0033A0', 'solid', ['Bento', 'Al Ghanam', 'Simakan', 'Laporte', 'Boushal', 'Brozovic', 'Otavio', 'Talisca', 'Mane', 'Angelo', 'C Ronaldo']),
  'Al Ittihad': mk('Al Ittihad', 'الاتحاد السعودي', 'ITT', 86, 'saudi', 'L. Blanc', 'لوران بلان', 'shield', 0xffc700, 0x111827, 0x111827, 0x111827, '#FFC700', '#111827', 'stripes', ['Rajkovic', 'Al Shanqeeti', 'Pereira', 'Al Mousa', 'Mitaj', 'Kante', 'Fabinho', 'Aouar', 'Diaby', 'Bergwijn', 'Benzema']),
  'Al Ahli KSA': mk('Al Ahli KSA', 'الأهلي السعودي', 'AHS', 85, 'saudi', 'M. Jaissle', 'يايسله', 'shield', 0x006c35, 0xffffff, 0xffffff, 0x006c35, '#006C35', '#FFFFFF', 'solid', ['Mendy', 'Majrashi', 'Demiral', 'Ibanez', 'Al Ammar', 'Kessie', 'Veiga', 'Mahrez', 'Galeno', 'Firmino', 'Toney']),

  // === SERIE A / BUNDESLIGA / LIGUE 1 (9 Elite Clubs) ===
  'Inter Milan': mk('Inter Milan', 'إنتر ميلان', 'INT', 90, 'seriea', 'S. Inzaghi', 'إنزاغي', 'circle', 0x010e80, 0x111827, 0x111827, 0x111827, '#010E80', '#111827', 'stripes', ['Sommer', 'Pavard', 'Acerbi', 'Bastoni', 'Dimarco', 'Barella', 'Calhanoglu', 'Mkhitaryan', 'Dumfries', 'Thuram', 'Lautaro']),
  'AC Milan': mk('AC Milan', 'إي سي ميلان', 'ACM', 87, 'seriea', 'S. Conceicao', 'كونسيساو', 'diamond', 0xfb090b, 0x111827, 0xf8fafc, 0x111827, '#FB090B', '#111827', 'stripes', ['Maignan', 'Emerson', 'Tomori', 'Pavlovic', 'Theo', 'Fofana', 'Reijnders', 'Pulisic', 'Leao', 'Chukwueze', 'Morata']),
  'Juventus': mk('Juventus', 'يوفنتوس', 'JUV', 87, 'seriea', 'T. Motta', 'موتا', 'banner', 0xffffff, 0x111827, 0xffffff, 0xffffff, '#FFFFFF', '#111827', 'stripes', ['Di Gregorio', 'Kalulu', 'Bremer', 'Gatti', 'Cambiaso', 'Locatelli', 'Thuram', 'Koopmeiners', 'Yildiz', 'Conceicao', 'Vlahovic']),
  'Napoli': mk('Napoli', 'نابولي', 'NAP', 86, 'seriea', 'A. Conte', 'كونتي', 'circle', 0x0087d1, 0xffffff, 0xffffff, 0x0087d1, '#0087D1', '#FFFFFF', 'solid', ['Meret', 'Di Lorenzo', 'Rrahmani', 'Buongiorno', 'Olivera', 'Lobotka', 'Anguissa', 'McTominay', 'Politano', 'Neres', 'Lukaku']),
  'Bayern Munich': mk('Bayern Munich', 'بايرن ميونخ', 'FCB', 92, 'bundesliga', 'V. Kompany', 'كومباني', 'circle', 0xdc052d, 0xffffff, 0xdc052d, 0xdc052d, '#DC052D', '#0066B2', 'solid', ['Neuer', 'Kimmich', 'Upamecano', 'Kim', 'Davies', 'Palhinha', 'Goretzka', 'Musiala', 'Olise', 'Sane', 'Kane']),
  'Dortmund': mk('Dortmund', 'بوروسيا دورتموند', 'BVB', 86, 'bundesliga', 'N. Sahin', 'شاهين', 'circle', 0xfde100, 0x111827, 0x111827, 0xfde100, '#FDE100', '#111827', 'solid', ['Kobel', 'Ryerson', 'Anton', 'Schlotterbeck', 'Bensebaini', 'Can', 'Sabitzer', 'Brandt', 'Adeyemi', 'Gittens', 'Guirassy']),
  'PSG': mk('PSG', 'باريس سان جيرمان', 'PSG', 91, 'ligue1', 'L. Enrique', 'لويس إنريكي', 'circle', 0x004170, 0xda291c, 0x004170, 0x004170, '#004170', '#DA291C', 'solid', ['Donnarumma', 'Hakimi', 'Marquinhos', 'Pacho', 'Mendes', 'Vitinha', 'Neves', 'Ruiz', 'Dembele', 'Barcola', 'Kvara']),
  'Marseille': mk('Marseille', 'مارسيليا', 'OM', 83, 'ligue1', 'R. De Zerbi', 'دي زيربي', 'shield', 0xffffff, 0x2faee0, 0xffffff, 0xffffff, '#2FAEE0', '#FFFFFF', 'solid', ['Rulli', 'Murillo', 'Balerdi', 'Cornelius', 'Merlin', 'Hojbjerg', 'Rabiot', 'Greenwood', 'Harit', 'Henrique', 'Gouiri']),
};

export const TEAM_NAMES = Object.keys(TEAMS);

export const TRANSFER_MARKET: import('./types').TransferPlayer[] = [
  { id: 't1', name: 'Arnold', fromClub: 'Liverpool', toClub: 'Real Madrid', position: 'DF', rating: 89, feeLabel: 'مجاني', tier: 'featured' },
  { id: 't2', name: 'Wirtz', fromClub: 'Leverkusen', toClub: 'Liverpool', position: 'MF', rating: 92, feeLabel: '125M€', tier: 'iconic' },
  { id: 't3', name: 'Marmoush', fromClub: 'Frankfurt', toClub: 'Man City', position: 'FW', rating: 88, feeLabel: '75M€', tier: 'featured' },
  { id: 't4', name: 'Rashford', fromClub: 'Man Utd', toClub: 'Barcelona', position: 'FW', rating: 86, feeLabel: 'إعارة', tier: 'featured' },
  { id: 't5', name: 'Gyokeres', fromClub: 'Sporting', toClub: 'Arsenal', position: 'FW', rating: 90, feeLabel: '75M€', tier: 'iconic' },
  { id: 't6', name: 'Kvara', fromClub: 'Napoli', toClub: 'PSG', position: 'FW', rating: 90, feeLabel: '70M€', tier: 'iconic' },
  { id: 't7', name: 'Huijsen', fromClub: 'Bournemouth', toClub: 'Real Madrid', position: 'DF', rating: 85, feeLabel: '60M€', tier: 'gold' },
  { id: 't8', name: 'Frimpong', fromClub: 'Leverkusen', toClub: 'Liverpool', position: 'DF', rating: 87, feeLabel: '40M€', tier: 'featured' },
  { id: 't9', name: 'Cherki', fromClub: 'Lyon', toClub: 'Man City', position: 'MF', rating: 86, feeLabel: '42M€', tier: 'featured' },
  { id: 't10', name: 'Zizo', fromClub: 'Zamalek', toClub: 'Al Ahly', position: 'FW', rating: 85, feeLabel: 'صفقة القرن', tier: 'gold' },
  { id: 't11', name: 'Cunha', fromClub: 'Wolves', toClub: 'Man Utd', position: 'FW', rating: 86, feeLabel: '74M€', tier: 'featured' },
  { id: 't12', name: 'Isak', fromClub: 'Newcastle', toClub: 'Liverpool', position: 'FW', rating: 90, feeLabel: '120M€', tier: 'iconic' },
  { id: 't13', name: 'Osimhen', fromClub: 'Napoli', toClub: 'Galatasaray', position: 'FW', rating: 89, feeLabel: '75M€', tier: 'featured' },
  { id: 't14', name: 'De Bruyne', fromClub: 'Man City', toClub: 'Napoli', position: 'MF', rating: 90, feeLabel: 'مجاني', tier: 'iconic' },
  { id: 't15', name: 'Zubimendi', fromClub: 'Real Sociedad', toClub: 'Arsenal', position: 'MF', rating: 87, feeLabel: '60M€', tier: 'featured' },
  { id: 't16', name: 'Duran', fromClub: 'Aston Villa', toClub: 'Al Nassr', position: 'FW', rating: 85, feeLabel: '77M€', tier: 'gold' },
];

export function getTeamsByLeague(league: LeagueId): string[] {
  return TEAM_NAMES.filter((n) => TEAMS[n].league === league);
}

export function getTeamsForCompetition(comp: CompetitionId, userTeam: string): string[] {
  if (comp === 'league') {
    const l = TEAMS[userTeam]?.league || 'laliga';
    return getTeamsByLeague(l);
  }
  if (comp === 'ucl') {
    return ['Real Madrid', 'Barcelona', 'Man City', 'Liverpool', 'Arsenal', 'Bayern Munich', 'Inter Milan', 'PSG'];
  }
  if (comp === 'caf') {
    return ['Al Ahly', 'Zamalek', 'Pyramids', 'Al Masry'];
  }
  if (comp === 'afc') {
    return ['Al Hilal', 'Al Nassr', 'Al Ittihad', 'Al Ahli KSA'];
  }
  return TEAM_NAMES;
}

export function pickRandomOpponent(userTeam: string): string {
  const pool = TEAM_NAMES.filter((t) => t !== userTeam);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function kitsTooSimilar(a: TeamData, b: TeamData): boolean {
  const ca = [(a.primaryColor >> 16) & 255, (a.primaryColor >> 8) & 255, a.primaryColor & 255];
  const cb = [(b.primaryColor >> 16) & 255, (b.primaryColor >> 8) & 255, b.primaryColor & 255];
  return Math.hypot(ca[0] - cb[0], ca[1] - cb[1], ca[2] - cb[2]) < 95;
}

export function getEffectiveKit(team: TeamData, isAwayClash: boolean) {
  if (!isAwayClash) {
    return {
      primaryColor: team.primaryColor,
      secondaryColor: team.secondaryColor,
      shortsColor: team.shortsColor,
      socksColor: team.socksColor,
      pattern: team.pattern,
    };
  }
  const lum =
    (((team.primaryColor >> 16) & 255) * 299 +
      ((team.primaryColor >> 8) & 255) * 587 +
      (team.primaryColor & 255) * 114) /
    1000;
  if (lum > 140) {
    return {
      primaryColor: 0x111827,
      secondaryColor: 0xffd900,
      shortsColor: 0x0f172a,
      socksColor: 0x111827,
      pattern: 'solid' as const,
    };
  }
  return {
    primaryColor: 0xf8fafc,
    secondaryColor: team.primaryColor,
    shortsColor: 0x1e293b,
    socksColor: 0xf8fafc,
    pattern: 'solid' as const,
  };
}
