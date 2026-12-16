// js/catalog.js
function parseCSV(text) {
    var firstLine = text.split('\n')[0];
    var semicolons = (firstLine.match(/;/g) || []).length; 
    var commas = (firstLine.match(/,/g) || []).length; 
    var tabs = (firstLine.match(/\t/g) || []).length;
    var delimiter = ';'; 
    if (commas > semicolons && commas > tabs) delimiter = ',';
    if (tabs > semicolons && tabs > commas) delimiter = '\t';
    var rows = []; var row = []; var cur = ''; var inQuotes = false;
    for (var i = 0; i < text.length; i++) {
        var ch = text[i]; var next = text[i + 1];
        if (ch === '"') { if (inQuotes && next === '"') { cur += '"'; i++; } else { inQuotes = !inQuotes; } } 
        else if (ch === delimiter && !inQuotes) { row.push(cur.trim()); cur = ''; } 
        else if ((ch === '\n' || (ch === '\r' && next === '\n')) && !inQuotes) { if (ch === '\r') i++; row.push(cur.trim()); if (row.length > 1) rows.push(row); row = []; cur = ''; } 
        else { cur += ch; } 
    }
    if (cur || row.length) { row.push(cur.trim()); rows.push(row); } return rows;
}

function processCSVToArray(csvText, sourceName) {
    var result = [];
    try {
        var rows = parseCSV(csvText); if (rows.length < 2) return result;
        var headers = rows[0].map(function(h) { return h.replace(/^\ufeff/, '').trim().toLowerCase(); });
        function getIdx(exactNames, partialNames) {
            for (var i = 0; i < exactNames.length; i++) { var idx = headers.indexOf(exactNames[i]); if (idx !== -1) return idx; }
            if (partialNames) { for (var i = 0; i < headers.length; i++) { for (var j = 0; j < partialNames.length; j++) { if (headers[i].indexOf(partialNames[j]) !== -1) return i; } } }
            return -1;
        }
        var idxName = getIdx(['name', 'наименование элемента', 'наименование'], ['наименование']);
        var idxArt = getIdx(['vendor_code', 'артикул'], ['артикул']);
        var idxBrand = getIdx(['brand', 'бренд', 'производитель'], ['бренд', 'производитель']);
        var idxPrice = getIdx(['цена "розничная цена"', 'цена рц', 'price', 'цена'], ['цена']);
        var idxDesc = getIdx(['description_short', 'детальное описание', 'описание'], ['описание']);
        var idxSpecs = getIdx(['specs', 'характеристики'], ['характеристик']);
        var idxImg = getIdx(['media_img', 'детальная картинка', 'изображение/1'], ['картинка', 'фото']);
        var idxCat1 = getIdx(['parentid_name1', 'название основго раздела', 'группа товаров'], ['раздел', 'категория']);
        var idxCat2 = getIdx(['parentid_name2', 'название раздела', 'подкатегория'], ['подкатегория']);
        var idxCat3 = getIdx(['parentid_name3', 'название подраздела', 'подраздел'], ['подраздел']);
        
        if (idxName === -1 || idxArt === -1) return result;
        
        for (var i = 1; i < rows.length; i++) {
            var r = rows[i]; if (!r[idxName]) continue;
            
            var descText = idxDesc >= 0 ? r[idxDesc] : ''; 
            descText = descText.replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim(); 
            
            var specsText = idxSpecs >= 0 ? r[idxSpecs] : '';
            if (specsText) {
                specsText = specsText
                    .replace(/\r/g, '\n')
                    .replace(/<br\s*\/?>/gi, '\n')
                    .replace(/<\/t[rd]>/gi, '\n')
                    .replace(/<[^>]*>?/gm, '')
                    .replace(/&nbsp;/g, ' ')
                    .replace(/[ \t]+/g, ' ')
                    .replace(/\n[ \t]+/g, '\n')
                    .replace(/\n{2,}/g, '\n')
                    .trim();
            }
            
            var priceVal = idxPrice >= 0 ? (r[idxPrice] || '') : '';
            priceVal = priceVal.replace(/\.0+$/, '').replace(/\./g, ',');
            
            var imgUrl = idxImg >= 0 ? r[idxImg] : ''; 
            if (imgUrl.indexOf('|') !== -1) imgUrl = imgUrl.split('|')[0]; 
            if (imgUrl.indexOf(',') !== -1) imgUrl = imgUrl.split(',')[0];
            
            result.push({ 
                name: r[idxName], 
                art: r[idxArt], 
                brand: idxBrand >= 0 ? r[idxBrand] : '', 
                price: priceVal, 
                desc: descText, 
                specs: specsText,
                img: imgUrl,
                cat1: idxCat1 >= 0 ? r[idxCat1] : '',
                cat2: idxCat2 >= 0 ? r[idxCat2] : '',
                cat3: idxCat3 >= 0 ? r[idxCat3] : '',
                source: sourceName
            });
        }
    } catch(e) { console.error('Ошибка при чтении ' + sourceName, e); } 
    return result;
}

function loadFile(url, callback) {
    var xhr = new XMLHttpRequest(); 
    xhr.open('GET', url, true); 
    xhr.responseType = 'arraybuffer';
    xhr.onload = function() {
        if (xhr.status === 200 || xhr.status === 0) {
            try { 
                var text = ''; 
                try { text = new TextDecoder('utf-8', { fatal: true }).decode(xhr.response); } 
                catch (e) { text = new TextDecoder('windows-1251').decode(xhr.response); } 
                callback(text); 
            } catch (e) { callback(''); }
        } else { callback(''); }
    }; 
    xhr.onerror = function() { callback(''); };
    xhr.send();
}

function loadAllProducts(callback) {
    var allProducts = [];
    loadFile('./price.csv', function(toolsText) {
        allProducts = allProducts.concat(processCSVToArray(toolsText, 'tools'));
        loadFile('./price_bifaces.csv', function(bifacesText) {
            allProducts = allProducts.concat(processCSVToArray(bifacesText, 'bifaces'));
            loadFile('./price_tpro.csv', function(tproPriceText) {
                var tproPricesData = processCSVToArray(tproPriceText, 'tpro prices'); 
                var tproPricesMap = {};
                tproPricesData.forEach(function(item) { if (item.art) tproPricesMap[item.art] = item.price; });
                
                loadFile('./price_tpro_img.csv', function(tproImgText) {
                    var tproImagesData = processCSVToArray(tproImgText, 'tpro images');
                    tproImagesData.forEach(function(item) { 
                        if (item.art && tproPricesMap[item.art]) { item.price = tproPricesMap[item.art]; } 
                        allProducts.push(item); 
                    });
                    loadFile('./price_eland.csv', function(elandText) {
                        allProducts = allProducts.concat(processCSVToArray(elandText, 'eland'));
                        callback(allProducts);
                    });
                });
            });
        });
    });
}
