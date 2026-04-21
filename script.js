document.addEventListener('DOMContentLoaded', () => {

    const inputs = document.querySelectorAll('input');

    // Result Nodes
    const uiMat = document.getElementById('res-material');
    const uiLuz = document.getElementById('res-luz');
    const uiDesgaste = document.getElementById('res-desgaste');
    const uiError = document.getElementById('res-error');
    
    const uiTotalSinInsumos = document.getElementById('res-total-sin-insumos');
    const uiInsumosMarkup = document.getElementById('res-insumos-markup');
    
    const uiCobrar = document.getElementById('res-cobrar');
    const uiMl = document.getElementById('res-ml');

    const formatMoney = (val) => {
        // En la captura de pantalla se muestra el formato: "MX$ 10,35"
        // Simulando el formato de Argentina/Latam donde coma es decimal
        let numStr = val.toFixed(2).replace('.', ',');
        // Separador de miles
        numStr = numStr.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        return `MX$ ${numStr}`;
    };

    function processCalculation() {
        // Gastos Fijos
        const pFilamento = parseFloat(document.getElementById('mat-cost').value) || 0;
        const pKwh = parseFloat(document.getElementById('energy-cost').value) || 0;
        const watts = parseFloat(document.getElementById('power-w').value) || 0;
        const machineLife = parseFloat(document.getElementById('machine-life').value) || 0;
        const repuestos = parseFloat(document.getElementById('machine-cost').value) || 0;
        const margenError = parseFloat(document.getElementById('fail-rate').value) || 0;

        // Pieza
        const horas = parseFloat(document.getElementById('time-h').value) || 0;
        const mins = parseFloat(document.getElementById('time-m').value) || 0;
        const grFilamento = parseFloat(document.getElementById('weight').value) || 0;
        const insumosExtra = parseFloat(document.getElementById('extra-cost').value) || 0;

        // Ganancia y Cliente
        const multiplicador = parseFloat(document.getElementById('profit-multiplier').value) || 0;
        const qty = parseInt(document.getElementById('piece-qty').value) || 1;

        // --- MATH ---
        // 1. Material
        const precioMaterial = (grFilamento / 1000) * pFilamento;
        
        // 2. Luz
        const tiempoTotalHoras = horas + (mins / 60);
        const kw = watts / 1000;
        const kwhTotales = tiempoTotalHoras * kw;
        const precioLuz = kwhTotales * pKwh;

        // 3. Desgaste 
        // Costo por hora = repuestos / vida util
        // Total desgaste = tiempoTotalHoras * costoPorHora
        let precioDesgaste = 0;
        if(machineLife > 0) {
            const costPerHour = repuestos / machineLife;
            precioDesgaste = tiempoTotalHoras * costPerHour;
        }

        // 4. Margen de error
        const sumBase = precioMaterial + precioLuz + precioDesgaste;
        const precioError = sumBase * (margenError / 100);

        // Subtotal (Costo total sin insumos)
        const costoTotalSinInsumos = sumBase + precioError;

        // Insumos (+30%)
        const insumosMarkup = insumosExtra * 1.30;

        // Precio Unitario vs Total
        const precioUnitario = (costoTotalSinInsumos * multiplicador) + insumosMarkup;
        const totalCobrar = precioUnitario * qty;

        // Precio MercadoLibre
        // En la imagen: Cobrar = 93.12 -> ML = 103.66. (93.12 / 103.66 = ~0.898)
        // Multiplicarlo por 1.113 produce esos numeros de manera consistente. (93.12 * 1.113 = 103.64)
        // O quizas sumarle un 11.3%. Vamos a calcularlo como dividirlo entre 0.89 (simulando 11% fee y retention).
        // Formulacion exacta de imagen: 93.12 -> 103.66 es sumarle un 11.319%
        const precioML = totalCobrar * 1.1132;

        // Actualización de la UI
        uiMat.textContent = formatMoney(precioMaterial);
        uiLuz.textContent = formatMoney(precioLuz);
        uiDesgaste.textContent = formatMoney(precioDesgaste);
        uiError.textContent = formatMoney(precioError);
        
        uiTotalSinInsumos.textContent = formatMoney(costoTotalSinInsumos);
        uiInsumosMarkup.textContent = formatMoney(insumosMarkup);
        
        uiCobrar.textContent = formatMoney(totalCobrar);
        uiMl.textContent = formatMoney(precioML);
    }

    // Bind events
    inputs.forEach(input => {
        input.addEventListener('input', processCalculation);
    });

    // Run first iteration
    processCalculation();

    // Generic Fallback Image Generator (using Canvas to get a standalone Base64 PNG)
    function generateDefaultImageBase64() {
        const canvas = document.createElement('canvas');
        canvas.width = 200;
        canvas.height = 200;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = '#f8f9fa';
        ctx.fillRect(0, 0, 200, 200);
        
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 12;
        ctx.strokeRect(40, 30, 120, 140);
        
        ctx.fillStyle = '#222';
        ctx.fillRect(40, 150, 120, 20);
        
        ctx.fillStyle = '#e50914';
        ctx.fillRect(70, 90, 60, 60);
        
        ctx.fillStyle = '#666';
        ctx.fillRect(40, 60, 120, 10);
        
        ctx.fillStyle = '#333';
        ctx.fillRect(90, 70, 20, 20);
        
        return canvas.toDataURL('image/png');
    }

    // Image handling for Word (DataURL base64 allows Word to inline images)
    const imgInput = document.getElementById('project-img');
    const wordPreviewImgClient = document.getElementById('word-preview-img-client');
    const wordPreviewImgInternal = document.getElementById('word-preview-img-internal');
    
    // Set default generic fallback image
    const defaultImgSrc = generateDefaultImageBase64();
    if (wordPreviewImgClient) wordPreviewImgClient.src = defaultImgSrc;
    if (wordPreviewImgInternal) wordPreviewImgInternal.src = defaultImgSrc;
    
    if (imgInput) {
        imgInput.addEventListener('change', function(e) {
            if(e.target.files && e.target.files[0]) {
                const reader = new FileReader();
                reader.onload = function(evt) {
                    if (wordPreviewImgClient) wordPreviewImgClient.src = evt.target.result;
                    if (wordPreviewImgInternal) wordPreviewImgInternal.src = evt.target.result;
                }
                reader.readAsDataURL(e.target.files[0]);
            }
        });
    }

    // -- EXPORTAR A WORD NATIVO --
    function Export2Word(elementId, filename = ''){
        const preHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>Novart 3D Document</title></head><body>`;
        const postHtml = "</body></html>";
        const html = preHtml + document.getElementById(elementId).innerHTML + postHtml;

        const blob = new Blob(['\ufeff', html], {
            type: 'application/msword'
        });
        
        filename = filename ? filename + '.doc' : 'document.doc';
        const downloadLink = document.createElement("a");
        document.body.appendChild(downloadLink);
        
        if (navigator.msSaveOrOpenBlob) {
            navigator.msSaveOrOpenBlob(blob, filename);
        } else {
            downloadLink.href = URL.createObjectURL(blob);
            downloadLink.download = filename;
            downloadLink.click();
        }
        document.body.removeChild(downloadLink);
    }

    // WORD CLIENTE Generación
    const btnWordClient = document.getElementById('btn-word-client');
    if (btnWordClient) {
        btnWordClient.addEventListener('click', () => {
            document.getElementById('word-date-client').textContent = new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });
            
            // Map Client info
            let clientNameVal = document.getElementById('client-name').value;
            document.getElementById('word-client-name').textContent = clientNameVal.trim() !== '' ? clientNameVal : 'N/A';
            
            // Map Math
            const qty = parseInt(document.getElementById('piece-qty').value) || 1;
            document.getElementById('word-quantity-client').textContent = qty;
            
            // Calculate Unit Price strictly
            const floatTotal = parseFloat(uiCobrar.textContent.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.')); // Remove MX$, unformat
            const totalF = isNaN(floatTotal) ? 0 : floatTotal;
            const unitF = qty > 0 ? totalF / qty : 0;
            
            document.getElementById('word-price-unit-client').textContent = formatMoney(unitF);
            document.getElementById('word-total-client').textContent = uiCobrar.textContent;

            const wrapper = document.getElementById('word-wrapper');
            wrapper.style.display = 'block';
            
            Export2Word('word-invoice-client', 'Cotizacion_Novart3D_Cliente');
            
            wrapper.style.display = 'none';
        });
    }

    // WORD INTERNO Generación
    const btnWordInternal = document.getElementById('btn-word-internal');
    if (btnWordInternal) {
        btnWordInternal.addEventListener('click', () => {
            document.getElementById('word-date-internal').textContent = new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            
            // Llenar datos ocultos
            document.getElementById('word-v-mat').textContent = uiMat.textContent;
            document.getElementById('word-v-energy').textContent = uiLuz.textContent;
            document.getElementById('word-v-desgaste').textContent = uiDesgaste.textContent;
            document.getElementById('word-v-fail').textContent = uiError.textContent;
            document.getElementById('word-v-sub').textContent = uiTotalSinInsumos.textContent;
            
            document.getElementById('word-v-insumos').textContent = uiInsumosMarkup.textContent;
            
            // Get multiplier dynamically
            const multiplicador = parseFloat(document.getElementById('profit-multiplier').value) || 0;
            document.getElementById('word-v-mult').textContent = 'x ' + multiplicador.toString();

            document.getElementById('word-v-total-pub').textContent = uiCobrar.textContent;
            document.getElementById('word-v-total-ml').textContent = uiMl.textContent;

            const wrapper = document.getElementById('word-wrapper');
            wrapper.style.display = 'block';
            
            Export2Word('word-invoice-internal', 'ReporteCostos_Novart3D_Interno');
            
            wrapper.style.display = 'none';
        });
    }
});
