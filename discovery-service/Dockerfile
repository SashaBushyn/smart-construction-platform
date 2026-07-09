# Build context: корінь репозиторію (потрібен для multi-module Maven build)
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml .
COPY discovery-service/pom.xml discovery-service/pom.xml
RUN mvn -q -pl discovery-service -am dependency:go-offline
COPY discovery-service discovery-service
RUN mvn -q -pl discovery-service -am package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /workspace/discovery-service/target/discovery-service.jar app.jar
EXPOSE 8761
ENTRYPOINT ["java", "-jar", "app.jar"]
