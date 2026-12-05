package com.proyecto.servicios.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping({"/catalogos", "/v1/catalogos"})
@CrossOrigin(origins = "*")
@Tag(name = "Catálogos", description = "Catálogos oficiales para registro, onboarding y edición de perfil")
public class CatalogosController {

    private static final Map<String, List<Map<String, Object>>> MUNICIPIOS_POR_ENTIDAD = new LinkedHashMap<>();

    static {
        agregarMunicipios("01", "Aguascalientes", "Jesús María", "Calvillo", "Rincón de Romos");
        agregarMunicipios("02", "Tijuana", "Mexicali", "Ensenada", "Playas de Rosarito", "Tecate");
        agregarMunicipios("03", "La Paz", "Los Cabos", "Comondú", "Loreto");
        agregarMunicipios("04", "Campeche", "Carmen", "Champotón", "Escárcega");
        agregarMunicipios("05", "Saltillo", "Torreón", "Monclova", "Piedras Negras");
        agregarMunicipios("06", "Colima", "Manzanillo", "Villa de Álvarez", "Tecomán");
        agregarMunicipios("07", "Tuxtla Gutiérrez", "Tapachula", "San Cristóbal de las Casas", "Comitán");
        agregarMunicipios("08", "Chihuahua", "Juárez", "Cuauhtémoc", "Delicias");
        agregarMunicipios("09", "Álvaro Obregón", "Azcapotzalco", "Benito Juárez", "Coyoacán", "Cuauhtémoc", "Gustavo A. Madero", "Iztapalapa", "Miguel Hidalgo", "Tlalpan", "Venustiano Carranza");
        agregarMunicipios("10", "Durango", "Gómez Palacio", "Lerdo");
        agregarMunicipios("11", "León", "Celaya", "Irapuato", "Guanajuato", "Salamanca", "San Miguel de Allende");
        agregarMunicipios("12", "Acapulco de Juárez", "Chilpancingo de los Bravo", "Iguala", "Zihuatanejo");
        agregarMunicipios("13", "Pachuca de Soto", "Mineral de la Reforma", "Tulancingo", "Tula de Allende");
        agregarMunicipios("14", "Guadalajara", "Zapopan", "San Pedro Tlaquepaque", "Tonalá", "Puerto Vallarta");
        agregarMunicipios("15", "Toluca", "Ecatepec de Morelos", "Naucalpan de Juárez", "Nezahualcóyotl", "Tlalnepantla", "Metepec");
        agregarMunicipios("16", "Morelia", "Uruapan", "Zamora", "Lázaro Cárdenas");
        agregarMunicipios("17", "Cuernavaca", "Jiutepec", "Cuautla", "Temixco");
        agregarMunicipios("18", "Tepic", "Bahía de Banderas", "Santiago Ixcuintla");
        agregarMunicipios("19", "Monterrey", "San Pedro Garza García", "Guadalupe", "Apodaca", "San Nicolás de los Garza");
        agregarMunicipios("20", "Oaxaca de Juárez", "Salina Cruz", "San Juan Bautista Tuxtepec", "Santa Cruz Xoxocotlán");
        agregarMunicipios("21", "Puebla", "Tehuacán", "San Andrés Cholula", "San Pedro Cholula", "Atlixco");
        agregarMunicipios("22", "Querétaro", "San Juan del Río", "Corregidora", "El Marqués");
        agregarMunicipios("23", "Benito Juárez (Cancún)", "Solidaridad (Playa del Carmen)", "Othón P. Blanco", "Cozumel");
        agregarMunicipios("24", "San Luis Potosí", "Soledad de Graciano Sánchez", "Ciudad Valles", "Matehuala");
        agregarMunicipios("25", "Culiacán", "Mazatlán", "Ahome", "Guasave");
        agregarMunicipios("26", "Hermosillo", "Cajeme", "Nogales", "San Luis Río Colorado");
        agregarMunicipios("27", "Centro (Villahermosa)", "Cárdenas", "Comalcalco", "Macuspana");
        agregarMunicipios("28", "Reynosa", "Matamoros", "Nuevo Laredo", "Tampico", "Victoria");
        agregarMunicipios("29", "Tlaxcala", "Apizaco", "Huamantla", "Chiautempan");
        agregarMunicipios("30", "Veracruz", "Xalapa", "Coatzacoalcos", "Córdoba", "Orizaba", "Boca del Río");
        agregarMunicipios("31", "Mérida", "Kanasín", "Valladolid", "Progreso");
        agregarMunicipios("32", "Zacatecas", "Guadalupe", "Fresnillo", "Jerez");
    }

    private static void agregarMunicipios(String claveEntidad, String... nombres) {
        List<Map<String, Object>> lista = new ArrayList<>();
        int idx = 1;
        for (String nombre : nombres) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", Integer.parseInt(claveEntidad) * 100 + idx);
            item.put("claveEntidad", claveEntidad);
            item.put("nombre", nombre);
            lista.add(item);
            idx++;
        }
        MUNICIPIOS_POR_ENTIDAD.put(claveEntidad, lista);
    }

    public static boolean esMunicipioValidoParaEntidad(String claveEntidad, String municipio) {
        if (claveEntidad == null || municipio == null) return false;
        List<Map<String, Object>> lista = MUNICIPIOS_POR_ENTIDAD.get(claveEntidad);
        if (lista == null) return false;
        return lista.stream().anyMatch(m ->
                municipio.equalsIgnoreCase(String.valueOf(m.get("nombre"))) ||
                municipio.equals(String.valueOf(m.get("id"))));
    }

    @GetMapping("/generos")
    @Operation(summary = "Catálogo de géneros")
    public ResponseEntity<List<Map<String, Object>>> generos() {
        return ResponseEntity.ok(List.of(
                item(1, "H", "Hombre"),
                item(2, "M", "Mujer")
        ));
    }

    @GetMapping("/nacionalidades")
    @Operation(summary = "Catálogo de nacionalidades")
    public ResponseEntity<List<Map<String, Object>>> nacionalidades() {
        return ResponseEntity.ok(List.of(
                item(1, "MX", "Mexicana"),
                item(2, "US", "Estadounidense"),
                item(3, "CO", "Colombiana"),
                item(4, "AR", "Argentina"),
                item(5, "ES", "Española"),
                item(6, "OT", "Otra")
        ));
    }

    @GetMapping("/estados-civiles")
    @Operation(summary = "Catálogo de estados civiles")
    public ResponseEntity<List<Map<String, Object>>> estadosCiviles() {
        return ResponseEntity.ok(List.of(
                item(1, "SOL", "Soltero(a)"),
                item(2, "CAS", "Casado(a)"),
                item(3, "DIV", "Divorciado(a)"),
                item(4, "VIU", "Viudo(a)"),
                item(5, "UNI", "Unión Libre")
        ));
    }

    @GetMapping("/entidades")
    @Operation(summary = "Catálogo de entidades federativas INEGI (01-32 y NE)")
    public ResponseEntity<List<Map<String, Object>>> entidades() {
        return ResponseEntity.ok(List.of(
                entidad("01", "AS", "Aguascalientes"),
                entidad("02", "BC", "Baja California"),
                entidad("03", "BS", "Baja California Sur"),
                entidad("04", "CC", "Campeche"),
                entidad("05", "CL", "Coahuila"),
                entidad("06", "CM", "Colima"),
                entidad("07", "CS", "Chiapas"),
                entidad("08", "CH", "Chihuahua"),
                entidad("09", "DF", "Ciudad de México"),
                entidad("10", "DG", "Durango"),
                entidad("11", "GT", "Guanajuato"),
                entidad("12", "GR", "Guerrero"),
                entidad("13", "HG", "Hidalgo"),
                entidad("14", "JC", "Jalisco"),
                entidad("15", "MC", "Estado de México"),
                entidad("16", "MN", "Michoacán"),
                entidad("17", "MS", "Morelos"),
                entidad("18", "NT", "Nayarit"),
                entidad("19", "NL", "Nuevo León"),
                entidad("20", "OC", "Oaxaca"),
                entidad("21", "PL", "Puebla"),
                entidad("22", "QT", "Querétaro"),
                entidad("23", "QR", "Quintana Roo"),
                entidad("24", "SP", "San Luis Potosí"),
                entidad("25", "SL", "Sinaloa"),
                entidad("26", "SR", "Sonora"),
                entidad("27", "TC", "Tabasco"),
                entidad("28", "TS", "Tamaulipas"),
                entidad("29", "TL", "Tlaxcala"),
                entidad("30", "VZ", "Veracruz"),
                entidad("31", "YN", "Yucatán"),
                entidad("32", "ZS", "Zacatecas"),
                entidad("NE", "NE", "Nacido en el Extranjero")
        ));
    }

    @GetMapping("/municipios/{claveEntidad}")
    @Operation(summary = "Catálogo de municipios por clave de entidad INEGI")
    public ResponseEntity<List<Map<String, Object>>> municipios(@PathVariable String claveEntidad) {
        return ResponseEntity.ok(MUNICIPIOS_POR_ENTIDAD.getOrDefault(claveEntidad, Collections.emptyList()));
    }

    @GetMapping("/profesiones")
    @Operation(summary = "Catálogo de profesiones")
    public ResponseEntity<List<Map<String, Object>>> profesiones() {
        return ResponseEntity.ok(List.of(
                item(1, "ING", "Ingeniero(a) / Sistemas"),
                item(2, "DOC", "Docente / Profesor(a)"),
                item(3, "MED", "Médico / Ciencias de la Salud"),
                item(4, "ADM", "Administrador(a) / Contaduría"),
                item(5, "DER", "Abogado(a) / Derecho"),
                item(6, "EST", "Estudiante"),
                item(7, "COM", "Comerciante / Emprendedor(a)"),
                item(8, "EMP", "Empleado(a) Sector Privado"),
                item(9, "SER", "Servidor(a) Público"),
                item(10, "IND", "Profesionista Independiente")
        ));
    }

    @GetMapping("/montos-operacion")
    @Operation(summary = "Catálogo de rangos de monto de operación (incrementos de $5,000 MXN)")
    public ResponseEntity<List<Map<String, Object>>> montosOperacion() {
        return ResponseEntity.ok(List.of(
                rango(1, "Hasta $5,000 MXN", BigDecimal.ZERO, new BigDecimal("5000.00")),
                rango(2, "$5,001 a $10,000 MXN", new BigDecimal("5001.00"), new BigDecimal("10000.00")),
                rango(3, "$10,001 a $15,000 MXN", new BigDecimal("10001.00"), new BigDecimal("15000.00")),
                rango(4, "$15,001 a $20,000 MXN", new BigDecimal("15001.00"), new BigDecimal("20000.00")),
                rango(5, "$20,001 a $25,000 MXN", new BigDecimal("20001.00"), new BigDecimal("25000.00")),
                rango(6, "$25,001 a $50,000 MXN", new BigDecimal("25001.00"), new BigDecimal("50000.00"))
        ));
    }

    private Map<String, Object> item(int id, String clave, String nombre) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", id);
        map.put("clave", clave);
        map.put("nombre", nombre);
        return map;
    }

    private Map<String, Object> entidad(String clave, String codigoCurp, String nombre) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("clave", clave);
        map.put("codigoCurp", codigoCurp);
        map.put("nombre", nombre);
        return map;
    }

    private Map<String, Object> rango(int id, String descripcion, BigDecimal minAmount, BigDecimal maxAmount) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", id);
        map.put("descripcion", descripcion);
        map.put("minAmount", minAmount);
        map.put("maxAmount", maxAmount);
        return map;
    }
}
