package com.proyecto.servicios.entity.onboarding;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "clientes")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Cliente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 62)
    private String nombre;

    @Column(name = "segundo_nombre", length = 62)
    private String segundoNombre;

    @Column(name = "apellido_paterno", nullable = false, length = 62)
    private String apellidoPaterno;

    @Column(name = "apellido_materno", length = 62)
    private String apellidoMaterno;

    @Column(name = "fecha_nacimiento", nullable = false)
    private LocalDate fechaNacimiento;

    @Column(nullable = false, unique = true, length = 18)
    private String curp;

    @Column(nullable = false, unique = true, length = 13)
    private String rfc;

    @Column(nullable = false, length = 20)
    private String sexo;

    @Column(nullable = false, length = 50)
    private String nacionalidad;

    @Column(name = "estado_civil", nullable = false, length = 30)
    private String estadoCivil;

    @Column(name = "correo_electronico", nullable = false, unique = true, length = 100)
    private String correoElectronico;

    @Column(name = "telefono_movil", nullable = false, length = 10)
    private String telefonoMovil;

    @Column(name = "telefono_alternativo", length = 10)
    private String telefonoAlternativo;

    @Column(nullable = false, length = 100)
    private String ocupacion;

    @Column(nullable = false, length = 100)
    private String empresa;

    @Column(name = "ingreso_mensual", nullable = false, precision = 12, scale = 2)
    private BigDecimal ingresoMensual;

    @Column(nullable = false)
    private Boolean activo;

    @Column(nullable = false, length = 100)
    private String password;

    @Column(length = 50, unique = true)
    private String username;

    @Column(name = "entidad_nacimiento", length = 5)
    private String entidadNacimiento;

    @Column(name = "monto_operacion_max", precision = 15, scale = 2)
    private BigDecimal montoOperacionMax;

    @Column(name = "intentos_fallidos", nullable = false)
    @Builder.Default
    private Integer intentosFallidos = 0;

    @Column(name = "cuenta_bloqueada", nullable = false)
    @Builder.Default
    private Boolean cuentaBloqueada = false;

    @Column(name = "fecha_registro", updatable = false)
    private LocalDateTime fechaRegistro;

    @OneToOne(cascade = CascadeType.ALL)
    @JoinColumn(name = "domicilio_id", referencedColumnName = "id")
    private Domicilio domicilio;

    @PrePersist
    public void prePersist() {
        this.activo = true;
        this.fechaRegistro = LocalDateTime.now(ZoneId.of("America/Mexico_City"));
    }
}