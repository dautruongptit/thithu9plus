# Multi-stage build for any one Spring Boot service in this Maven reactor.
# Build context MUST be the `api/` directory. Select the module with --build-arg MODULE=services/<name>.
#
#   docker build --build-arg MODULE=services/auth-service -t thithu9plus-auth:latest ./api
#
# (docker-compose.yml passes MODULE per service.)

FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
COPY . .
# Builds every service at once and does not mention MODULE, so the six images share this one
# step instead of each running Maven. The dependencies live in a cache mount, not in the layer.
RUN --mount=type=cache,target=/root/.m2,sharing=locked mvn -B -ntp -DskipTests package

FROM eclipse-temurin:17-jre AS run
WORKDIR /app
# Run as a non-root user.
RUN groupadd --system app && useradd --system --uid 1001 --gid app appuser
ARG MODULE
COPY --from=build /build/${MODULE}/target/*.jar /app/app.jar
# Mount points of the upload volumes: an empty named volume takes its owner from here,
# otherwise it belongs to root and the services cannot write files.
RUN mkdir -p /app/documents /app/uploads && chown appuser:app /app/documents /app/uploads
USER appuser
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
