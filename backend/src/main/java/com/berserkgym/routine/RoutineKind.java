package com.berserkgym.routine;

/**
 * <ul>
 *   <li>PERSONAL: creada por un atleta ("Mis Rutinas"). Si es PUBLIC aparece en Plantillas &gt; Comunidad.</li>
 *   <li>TEMPLATE: creada por administración (Plantillas &gt; Administración; si es featured, sale en Inicio).</li>
 *   <li>ASSIGNED: diseñada por el entrenador para un atleta concreto (pestaña "Entrenador").</li>
 * </ul>
 */
public enum RoutineKind {
    PERSONAL,
    TEMPLATE,
    ASSIGNED
}
