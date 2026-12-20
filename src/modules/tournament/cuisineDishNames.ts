// Türk ve Meksika listeleri TasteAtlas'ın (tasteatlas.com) gerçek "En Yüksek Puanlı"
// sıralamalarından alınmıştır (ilk ~20 sıra + birkaç ek klasik). Diğer mutfaklar
// evrensel olarak tanınan klasik yemeklerden oluşuyor. "Ayran" gibi mutfağı temsil
// etmeyen/tekil örnekler listeden çıkarıldı.
export const CUISINE_DISH_NAMES: Record<string, string[]> = {
  turkish: [
    // TasteAtlas "Top 100 Turkish Foods" — en yüksek puanlı ilk sıralar
    'Kalamar tava', 'Antakya künefesi', 'Oltu cağ kebabı', 'Beyran çorbası',
    'Afyon sucuğu', 'Fıstıklı sarma', 'Hünkar beğendi', 'Piliç Topkapı',
    'Mercimek çorbası', 'Bal kaymak', 'Paçanga böreği', 'Maraş dondurması',
    'Islama köfte', 'Mantı', 'Lahmacun', 'Tantuni', 'Etli ekmek',
    'Fırın sütlaç', 'Sarma', 'Adana kebap', 'İskender kebap', 'Baklava',
    'Simit', 'Menemen', 'Çiğ köfte', 'Kısır', 'Karnıyarık', 'Döner kebap',
    'Gözleme', 'Kuru fasulye',
  ],
  mexican: [
    // TasteAtlas "Top 100 Mexican Foods" — en yüksek puanlı ilk sıralar
    'Quesabirria', 'Cochinita pibil', 'Chilaquiles', 'Caldo de queso',
    'Camarones al mojo de ajo', 'Esquites', 'Carlota de limón', 'Sopa de lima',
    'Carnitas', 'Barbacoa', 'Oaxaca cheese', 'Guacamole', 'Sopa Tarasca',
    'Pescado zarandeado', 'Quesadilla', 'Tres leches cake', 'Enchiladas Suizas',
    'Queso fundido', 'Taco', 'Tamale', 'Pozole', 'Churro', 'Mole sauce',
    'Fajita', 'Ceviche', 'Tostada', 'Flan', 'Chile relleno', 'Nachos',
    'Pico de gallo',
  ],
  italian: [
    'Pizza Margherita', 'Spaghetti alla carbonara', 'Lasagne', 'Risotto', 'Tiramisu',
    'Osso buco', 'Gnocchi', 'Bruschetta', 'Ravioli', 'Minestrone',
    'Panna cotta', 'Focaccia', 'Caprese salad', 'Arancini', 'Pesto',
    'Cannoli', 'Bolognese sauce', 'Polenta', 'Panzanella', 'Saltimbocca',
    'Pasta alla puttanesca', 'Vitello tonnato', 'Frittata', 'Caponata',
    'Ribollita', 'Cacio e pepe', 'Panettone', 'Tortellini',
    'Bistecca alla fiorentina', 'Zeppole', 'Gelato', 'Parmigiana',
  ],
  usa: [
    'Hamburger', 'Hot dog', 'Apple pie', 'Barbecue', 'Fried chicken',
    'Macaroni and cheese', 'Buffalo wing', 'Cheesecake', 'Clam chowder', 'Cornbread',
    'Meatloaf', 'Chili con carne', 'Pancake', 'Pulled pork', 'Grilled cheese',
    'Pumpkin pie', 'Biscuits and gravy', 'Coleslaw', 'Fruit cobbler dessert', 'Brisket',
    'Sloppy joe', 'Corn dog', 'Reuben sandwich', 'Jambalaya',
    'Gumbo', 'Chicken and waffles', 'Chocolate chip cookie',
    'Philly cheesesteak', 'Key lime pie', 'Lobster roll',
  ],
  french: [
    'Coq au vin', 'Croissant', 'Ratatouille', 'Beef bourguignon', 'Crème brûlée',
    'Quiche Lorraine', 'Macaron', 'Escargot', 'French onion soup', 'Bouillabaisse',
    'Crêpe', 'Cassoulet', 'Niçoise salad', 'Tarte Tatin', 'Soufflé',
    'Confit de canard', 'Croque monsieur', 'Madeleine cake', 'French toast',
    'Baguette', 'Vichyssoise', 'Pain au chocolat', 'Foie gras',
    'Quenelle', 'Clafoutis', 'Galette', 'Cordon bleu',
    'Éclair', 'Profiterole', 'Chocolate mousse',
  ],
  indian: [
    'Butter chicken', 'Biryani', 'Tandoori chicken', 'Samosa', 'Palak paneer',
    'Naan', 'Chana masala', 'Gulab jamun', 'Chicken tikka masala', 'Dal',
    'Aloo gobi', 'Vindaloo', 'Rogan josh', 'Pakora', 'Korma',
    'Jalfrezi', 'Lassi', 'Chicken tikka', 'Paneer tikka', 'Chapati',
    'Dosa', 'Idli', 'Vada', 'Rasam',
    'Chole bhature', 'Pav bhaji', 'Kheer', 'Jalebi',
    'Malai kofta', 'Rajma',
  ],
};