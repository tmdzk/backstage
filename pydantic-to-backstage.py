#!/usr/bin/env python3
"""
pydantic_to_backstage.py

Convert a Pydantic model instance into a Backstage catalog entity YAML.

Usage:
  python pydantic_to_backstage.py

You can copy the `to_backstage_entity()` + `entity_to_yaml()` functions into your codebase
and call them wherever you generate dynamic entities.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Type

import yaml


# ---------- Backstage schema helpers ----------

@dataclass
class BackstageEntityDefaults:
    api_version: str = "backstage.io/v1alpha1"
    kind: str = "Component"  # could be System, Resource, API, Group, etc.
    component_type: str = "service"
    lifecycle: str = "production"


def _pydantic_dump(obj: Any) -> Dict[str, Any]:
    """
    Supports Pydantic v2 (model_dump) and v1 (dict).
    """
    if hasattr(obj, "model_dump"):  # v2
        return obj.model_dump(exclude_none=True)
    if hasattr(obj, "dict"):  # v1
        return obj.dict(exclude_none=True)
    raise TypeError("Object does not look like a Pydantic model (no model_dump/dict).")


def to_backstage_entity(
    model: Any,
    *,
    defaults: BackstageEntityDefaults = BackstageEntityDefaults(),
    # mapping of pydantic keys -> backstage locations
    field_map: Optional[Dict[str, str]] = None,
) -> Dict[str, Any]:
    """
    Convert a Pydantic model instance to a Backstage entity dict.
    `field_map` lets you adapt your model keys to Backstage fields.

    Supported backstage targets (value side of field_map):
      - "metadata.name"
      - "metadata.title"
      - "metadata.description"
      - "metadata.tags"              (list[str])
      - "metadata.annotations"       (dict[str,str])
      - "metadata.labels"            (dict[str,str])
      - "metadata.links"             (list[dict])
      - "spec.owner"                 (string like 'group:default/platform' or 'platform')
      - "spec.system"                (string)
      - "spec.domain"                (string)
      - "spec.type"                  (string)
      - "spec.lifecycle"             (string)
      - "spec.subcomponentOf"        (string)
      - "spec.dependsOn"             (list[str] entity refs)
      - "spec.providesApis"          (list[str])
      - "spec.consumesApis"          (list[str])
    """
    data = _pydantic_dump(model)

    # default mapping guesses (override via field_map)
    mapping = {
        "name": "metadata.name",
        "title": "metadata.title",
        "description": "metadata.description",
        "tags": "metadata.tags",
        "annotations": "metadata.annotations",
        "labels": "metadata.labels",
        "links": "metadata.links",
        "owner": "spec.owner",
        "system": "spec.system",
        "domain": "spec.domain",
        "type": "spec.type",
        "lifecycle": "spec.lifecycle",
        "subcomponentOf": "spec.subcomponentOf",
        "dependsOn": "spec.dependsOn",
        "providesApis": "spec.providesApis",
        "consumesApis": "spec.consumesApis",
    }
    if field_map:
        mapping.update(field_map)

    # base entity
    entity: Dict[str, Any] = {
        "apiVersion": defaults.api_version,
        "kind": defaults.kind,
        "metadata": {},
        "spec": {},
    }

    # seed defaults for Component
    if defaults.kind.lower() == "component":
        entity["spec"]["type"] = defaults.component_type
        entity["spec"]["lifecycle"] = defaults.lifecycle

    def set_path(root: Dict[str, Any], path: str, value: Any) -> None:
        parts = path.split(".")
        cur = root
        for p in parts[:-1]:
            cur = cur.setdefault(p, {})
        cur[parts[-1]] = value

    # Apply mapping
    for src_key, target_path in mapping.items():
        if src_key not in data:
            continue
        set_path(entity, target_path, data[src_key])

    # If name still missing, try class name
    if "name" not in entity["metadata"]:
        entity["metadata"]["name"] = model.__class__.__name__.lower()

    # Useful: store the raw model payload as an annotation (optional)
    # (Don’t do this if it’s huge or contains secrets.)
    # entity["metadata"].setdefault("annotations", {})["example.com/raw"] = json.dumps(data)

    # Clean empty dicts
    if not entity["metadata"]:
        entity.pop("metadata", None)
    if not entity["spec"]:
        entity.pop("spec", None)

    return entity


def entity_to_yaml(entity: Dict[str, Any]) -> str:
    """
    Pretty YAML output suitable for Backstage catalog files.
    """
    return yaml.safe_dump(
        entity,
        sort_keys=False,
        default_flow_style=False,
        width=120,
    )


# ---------- Example usage ----------

if __name__ == "__main__":
    # Example Pydantic model (works for v1 or v2)
    try:
        from pydantic import BaseModel, Field
    except Exception as e:
        raise SystemExit("Please `pip install pydantic pyyaml`") from e

    class ServiceModel(BaseModel):
        name: str
        description: Optional[str] = None
        owner: str = "platform"
        system: Optional[str] = None
        lifecycle: str = "production"
        tags: List[str] = []
        links: List[Dict[str, str]] = Field(default_factory=list)
        annotations: Dict[str, str] = Field(default_factory=dict)

    svc = ServiceModel(
        name="vm",
        description="Virtual machine service",
        owner="platform",
        system="network",
        tags=["infra", "compute"],
        links=[{"url": "https://example.com/runbook", "title": "Runbook"}],
        annotations={"backstage.io/techdocs-ref": "dir:."},
    )

    entity = to_backstage_entity(svc)
    print(entity_to_yaml(entity))
