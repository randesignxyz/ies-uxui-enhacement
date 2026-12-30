import { useState } from 'react';
import { getCommunes, getDistricts, getProvinces, getVillages } from '@sothikhorn/cambodia-gazetteer';
import { Button, Form, Input, Select, message } from 'antd';
import type { FormInstance } from 'antd';
import AddressMap, { type MapLocation } from './AddressMap';
import PhoneInput from './PhoneInput';
import type { CustomerAttachment } from './CustomerAttachments';
import type { CustomerPhoto } from './CustomerPhotos';
import {
  RegistrationAttachmentsSection,
  RegistrationPhotoBlock,
  extractMapCoordinates,
} from './RegistrationSharedFields';

const khProvinces = getProvinces();

/** Prospect (P) registration sections matching the shared card layout across all customer types. */
export default function ProspectRegistrationFields({
  form,
  profilePhoto,
  onProfilePhotoChange,
  attachments,
  onAttachmentsChange,
  channelOptions,
  subChannelOptions,
  outletOptions,
  regionOptions,
  picOptions,
  sosOptions,
}: {
  form: FormInstance;
  profilePhoto: CustomerPhoto | null;
  onProfilePhotoChange: (photo: CustomerPhoto | null) => void;
  attachments: CustomerAttachment[];
  onAttachmentsChange: (files: CustomerAttachment[]) => void;
  channelOptions: string[];
  subChannelOptions: string[];
  outletOptions: string[];
  regionOptions: string[];
  picOptions: { value: string; label: string }[];
  sosOptions: string[];
}) {
  const [locationQuery, setLocationQuery] = useState('');
  const [searching, setSearching] = useState(false);

  const selectedProvince = Form.useWatch('prospectProvince', form) as string | undefined;
  const selectedDistrict = Form.useWatch('prospectDistrict', form) as string | undefined;
  const selectedCommune = Form.useWatch('prospectCommune', form) as string | undefined;
  const selectedVillage = Form.useWatch('prospectVillage', form) as string | undefined;
  const houseNo = Form.useWatch('prospectHouseNo', form) as string | undefined;
  const streetNo = Form.useWatch('prospectStreetNo', form) as string | undefined;
  const streetName = Form.useWatch('prospectStreetName', form) as string | undefined;
  const latRaw = Form.useWatch('latitude', form) as string | undefined;
  const lngRaw = Form.useWatch('longitude', form) as string | undefined;

  const provinceRecord = khProvinces.find(p => p.en_name === selectedProvince);
  const districtOptions = provinceRecord ? getDistricts(provinceRecord.code) : [];
  const districtRecord = districtOptions.find(d => d.en_name === selectedDistrict);
  const communeOptions = districtRecord ? getCommunes(districtRecord.code) : [];
  const communeRecord = communeOptions.find(c => c.en_name === selectedCommune);
  const villageOptions = communeRecord ? getVillages(communeRecord.code) : [];

  const parsedLat = Number(latRaw);
  const parsedLng = Number(lngRaw);
  const mapLocation: MapLocation | undefined =
    latRaw && lngRaw && Number.isFinite(parsedLat) && Number.isFinite(parsedLng) && Math.abs(parsedLat) <= 90 && Math.abs(parsedLng) <= 180
      ? { lat: parsedLat, lng: parsedLng }
      : undefined;

  const fullAddress = [houseNo, streetNo, streetName, selectedVillage, selectedCommune, selectedDistrict, selectedProvince]
    .map(part => String(part || '').trim())
    .filter(Boolean)
    .join(', ');

  const selectMapPoint = (point: MapLocation) => {
    form.setFieldsValue({
      latitude: point.lat.toFixed(6),
      longitude: point.lng.toFixed(6),
    });
    void form.validateFields(['latitude', 'longitude']);
  };

  const searchLocation = async () => {
    const query = locationQuery.trim();
    if (!query) {
      message.warning('Enter an address, paste a map link, or enter latitude, longitude.');
      return;
    }
    const direct = extractMapCoordinates(query);
    if (direct) {
      selectMapPoint(direct);
      return;
    }
    setSearching(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=kh&q=${encodeURIComponent(query)}`,
      );
      if (!response.ok) throw new Error();
      const results = (await response.json()) as { lat: string; lon: string }[];
      if (!results.length) {
        message.info('Location not found. Click on the map or enter coordinates manually.');
        return;
      }
      selectMapPoint({ lat: Number(results[0].lat), lng: Number(results[0].lon) });
    } catch {
      message.info('Address lookup is unavailable. Click on the map or enter coordinates.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <>
      <div className="customer-form-column">
        <section className="customer-form-section">
          <h3>Owner &amp; Shop</h3>
          <RegistrationPhotoBlock photo={profilePhoto} required onChange={onProfilePhotoChange} />

          <div className="customer-form-grid">
            <Form.Item name="name" label="Shop Name (EN)" rules={[{ required: true, whitespace: true, message: 'Enter Shop Name (EN)' }]}>
              <Input placeholder="Enter Shop Name (EN)" />
            </Form.Item>
            <Form.Item name="ownerName" label="Owner Name (EN)" rules={[{ required: true, whitespace: true, message: 'Enter Owner Name (EN)' }]}>
              <Input placeholder="Enter Owner Name (EN)" />
            </Form.Item>
            <Form.Item name="ownerNameKh" label="Owner Name (KH)">
              <Input placeholder="Enter Owner Name (KH)" />
            </Form.Item>
            <Form.Item name="ownerPhone" label="Phone Number" rules={[{ required: true, whitespace: true, message: 'Enter Phone Number' }]}>
              <PhoneInput placeholder="Enter Phone Number" />
            </Form.Item>
            <Form.Item name="phone2" label="Phone Number 2">
              <PhoneInput placeholder="Enter Phone Number 2" />
            </Form.Item>
          </div>
        </section>

        <section className="customer-form-section">
          <h3>Outlet Information</h3>
          <div className="customer-form-grid-3">
            <Form.Item name="channel" label="Channel" rules={[{ required: true, message: 'Select Channel' }]}>
              <Select placeholder="Select Channel" options={channelOptions.map(value => ({ value, label: value }))} />
            </Form.Item>
            <Form.Item name="subChannel" label="Sub Channel" rules={[{ required: true, message: 'Select Sub Channel' }]}>
              <Select showSearch placeholder="Select Sub Channel" options={subChannelOptions.map(value => ({ value, label: value }))} />
            </Form.Item>
            <Form.Item name="outletType" label="Outlet Type" rules={[{ required: true, message: 'Select Outlet Type' }]}>
              <Select showSearch placeholder="Select Outlet Type" options={outletOptions.map(value => ({ value, label: value }))} />
            </Form.Item>
            <Form.Item name="region" label="Region">
              <Select showSearch allowClear placeholder="Select Region" options={regionOptions.map(value => ({ value, label: value }))} />
            </Form.Item>
            <Form.Item name="assignedPic" label="Assigned PIC">
              <Select showSearch allowClear optionFilterProp="label" placeholder="Select Assigned PIC" options={picOptions} />
            </Form.Item>
            <Form.Item name="assignedSos" label="Assigned SoS">
              <Select allowClear placeholder="Select Assigned SoS" options={sosOptions.map(value => ({ value, label: value }))} />
            </Form.Item>
          </div>
        </section>

        <RegistrationAttachmentsSection attachments={attachments} required onChange={onAttachmentsChange} />
      </div>

      <div className="customer-form-column">
        <section className="customer-form-section">
          <h3>Map Location</h3>
        <div className="prospect-map-search">
          <label htmlFor="prospect-location-search">Find location by address, map link, or coordinates</label>
          <div className="prospect-map-search-row">
            <Input
              id="prospect-location-search"
              placeholder="Enter an address, paste a map link, or enter latitude, longitude"
              value={locationQuery}
              onChange={event => setLocationQuery(event.target.value)}
              onPressEnter={event => {
                event.preventDefault();
                void searchLocation();
              }}
            />
            <Button type="primary" loading={searching} onClick={() => void searchLocation()}>
              Search
            </Button>
          </div>
        </div>
        <AddressMap value={mapLocation} onChange={selectMapPoint} />
        <div className="customer-form-grid prospect-coordinates-grid">
          <Form.Item
            name="latitude"
            label="Latitude"
            rules={[
              { required: true, whitespace: true, message: 'Enter Latitude' },
              {
                validator: (_, value) => {
                  if (!value) return Promise.resolve();
                  const num = Number(value);
                  return Number.isFinite(num) && Math.abs(num) <= 90
                    ? Promise.resolve()
                    : Promise.reject(new Error('Enter a valid latitude (-90 to 90)'));
                },
              },
            ]}
          >
            <Input placeholder="Enter Latitude (e.g. 11.533086)" />
          </Form.Item>
          <Form.Item
            name="longitude"
            label="Longitude"
            rules={[
              { required: true, whitespace: true, message: 'Enter Longitude' },
              {
                validator: (_, value) => {
                  if (!value) return Promise.resolve();
                  const num = Number(value);
                  return Number.isFinite(num) && Math.abs(num) <= 180
                    ? Promise.resolve()
                    : Promise.reject(new Error('Enter a valid longitude (-180 to 180)'));
                },
              },
            ]}
          >
            <Input placeholder="Enter Longitude (e.g. 104.985207)" />
          </Form.Item>
        </div>
      </section>

      <section className="customer-form-section">
        <h3>Address</h3>
        <div className="customer-form-grid-4">
          <Form.Item name="prospectProvince" label="Province" rules={[{ required: true, message: 'Select Province' }]}>
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Select Province"
              options={khProvinces.map(p => ({ value: p.en_name, label: `${p.en_name} · ${p.name}` }))}
              onChange={() => {
                form.setFieldsValue({
                  prospectDistrict: undefined,
                  prospectCommune: undefined,
                  prospectVillage: undefined,
                });
              }}
            />
          </Form.Item>
          <Form.Item name="prospectDistrict" label="District" rules={[{ required: true, message: 'Select District' }]}>
            <Select
              showSearch
              disabled={!provinceRecord}
              optionFilterProp="label"
              placeholder="Select District"
              options={districtOptions.map(d => ({ value: d.en_name, label: `${d.en_name} · ${d.name}` }))}
              onChange={() => {
                form.setFieldsValue({ prospectCommune: undefined, prospectVillage: undefined });
              }}
            />
          </Form.Item>
          <Form.Item name="prospectCommune" label="Commune" rules={[{ required: true, message: 'Select Commune' }]}>
            <Select
              showSearch
              disabled={!districtRecord}
              optionFilterProp="label"
              placeholder="Select Commune"
              options={communeOptions.map(c => ({ value: c.en_name, label: `${c.en_name} · ${c.name}` }))}
              onChange={() => {
                form.setFieldsValue({ prospectVillage: undefined });
              }}
            />
          </Form.Item>
          <Form.Item name="prospectVillage" label="Village" rules={[{ required: true, message: 'Select Village' }]}>
            <Select
              showSearch
              disabled={!communeRecord}
              optionFilterProp="label"
              placeholder="Select Village"
              options={villageOptions.map(v => ({ value: v.en_name, label: `${v.en_name} · ${v.name}` }))}
            />
          </Form.Item>
        </div>
        <div className="customer-form-grid-3">
          <Form.Item name="prospectHouseNo" label="House No.">
            <Input placeholder="Enter House No." />
          </Form.Item>
          <Form.Item name="prospectStreetNo" label="Street No.">
            <Input placeholder="Enter Street No." />
          </Form.Item>
          <Form.Item name="prospectStreetName" label="Street Name">
            <Input placeholder="Enter Street Name" />
          </Form.Item>
        </div>
        <div className="prospect-full-address">
          <strong>Full Address:</strong> {fullAddress || '—'}
        </div>
        </section>
      </div>
    </>
  );
}
