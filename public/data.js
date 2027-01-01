// Starting content. The admin panel saves edits on top of this.
const WA='919108659308';
const CATS={sofas:['Sofas','p_sofa_green'],chairs:['Chairs','p_sling'],tables:['Tables','p_coffee'],storage:['Storage','p_shelf']};
const ROOMS={living:['Living rooms','cream'],kitchen:['Kitchens','kitchen'],wardrobe:['Wardrobes','wardrobe'],dining:['Dining','dining'],walls:['Shelves and walls','shelves']};
const PRODUCTS=[
['LF-SOF-01','sofas','Velvet three-seater','p_sofa_green',62000,'Deep seat, turned wooden legs and a soft green velvet cover.'],
['LF-SOF-02','sofas','Linen three-seater','p_sofa_cream',54000,'Light linen-look fabric on slim wooden legs. Easy to match.'],
['LF-CHR-01','chairs','Woven sling chair','p_sling',14500,'Solid wood frame with a hand-woven back and seat.'],
['LF-CHR-02','chairs','Channel armchair','p_arm',28500,'Rounded armchair with stitched channels, in burnt orange.'],
['LF-CHR-03','chairs','Wood-arm chair','p_oak',18900,'Dark frame, padded seat and smooth wooden armrests.'],
['LF-CHR-04','chairs','Bouclé lounge chair','p_lounge',26000,'Wide curved back in textured cream fabric.'],
['LF-CHR-05','chairs','Leather cube chair','p_cube',39000,'Tan leather cushions held in a polished steel frame.'],
['LF-CHR-06','chairs','Dining chair','p_chair',9800,'Curved wooden back with a thick round cushion.'],
['LF-CHR-07','chairs','Counter stool','p_stool',11200,'Slim metal legs with a padded back, for kitchen islands.'],
['LF-TBL-01','tables','Two-tier coffee table','p_coffee',22500,'Thick solid wood with rounded ends and an open lower shelf.'],
['LF-TBL-02','tables','Storage chest table','p_trunk',24000,'A coffee table that opens, with room inside for blankets.'],
['LF-TBL-03','tables','Round side table','p_round',8900,'Stone-look top on three tapered wooden legs.'],
['LF-TBL-04','tables','Glass coffee table','p_glass',19500,'Curved glass top on a sculpted dark wood base.'],
['LF-STR-01','storage','Open wall shelf','p_shelf',48000,'Full-height shelf with uneven bays for books and pots.'],
['LF-STR-02','storage','Cane-front sideboard','p_console',36500,'Low cabinet with woven door panels and metal legs.'],
['LF-STR-03','storage','Curved display cabinet','p_cabinet',41000,'Rounded wooden posts with four open shelves.']
].map(([id,cat,name,img,price,desc])=>({id,cat,name,img:'img/'+img+'.webp',price,desc}));
const WORKS=[
['living','Bright family lounge','cream','A pale, calm room built around one long sofa. Cane mirrors and a woven rug add texture without adding colour.'],
['kitchen','Dark fluted kitchen','kitchen','Fluted black fronts against warm wood, with a lit glass cabinet and an island for quick meals.'],
['wardrobe','Walk-in wardrobe','wardrobe','Open rails, low drawers and a bench that runs round the corner, so everything is in reach.'],
['dining','Evening dining corner','dining','A ribbed round table and a display cabinet, placed to catch the late sun.'],
['living','Double-height living room','loft','Tall windows, a stone feature wall and seating arranged to face both the view and the fire.'],
['walls','Full-height display wall','shelves','A wooden grid of uneven bays that turns one plain wall into the focus of the room.'],
['living','Open-plan lounge','living','The sofa marks the edge of the living area while the dining table stays in view behind it.'],
['wardrobe','Lit wardrobe','lit','Slim light strips run down each shelf, so the wardrobe also works as a soft night light.'],
['living','Colourful reading corner','console','One bright armchair, plants and a cane sideboard give a small corner its own character.'],
['walls','Built-in library','library','Painted shelves on both sides of the centre wall, with closed cupboards below.']
].map(([cat,name,img,desc],i)=>({id:'w'+i,cat,name,img:'img/'+img+'.webp',desc}));
const SERVICES=[
['Interior design','Homes, offices and shops. Planned before work starts.','cream'],
['Construction','New work or repair. Walls, floors, fittings.','loft'],
['Modular kitchens','Built around how you cook.','kitchen'],
['Wardrobes and storage','Made to fit your wall.','wardrobe'],
['Custom furniture','Your size. Your finish.','table']];
