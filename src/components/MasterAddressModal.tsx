import { useEffect, useRef, useState } from 'react';
import { getCommunes, getDistricts, getProvinces, getVillages } from '@sothikhorn/cambodia-gazetteer';
import { Country, State } from 'country-state-city';
import { Button, Input, Modal, Select, message } from 'antd';
import AddressMap, { type MapLocation } from './AddressMap';
import { extractMapCoordinates } from './RegistrationSharedFields';
import '../master-data.css';

export type MasterAddressValue = {
  country: string;
  houseNo: string;
  streetNo: string;
  province: string;
  district: string;
  commune: string;
  village: string;
  location?: MapLocation;
};

const khProvinces = getProvinces();
const normalizeDivision = (name: string) =>
  name.toLowerCase().replace(/province|district|khan|sangkat|\s|-/g, '');

/** Address modal matching Master Data's Vendor/Minor Add address UI. */
export default function MasterAddressModal({
  open,
  title = 'Add address',
  initialValue,
  onCancel,
  onSave,
}: {
  open: boolean;
  title?: string;
  initialValue?: Partial<MasterAddressValue>;
  onCancel: () => void;
  onSave: (value: MasterAddressValue) => void;
}) {
  const [country, setCountry] = useState('Cambodia');
  const [houseNo, setHouseNo] = useState('');
  const [streetNo, setStreetNo] = useState('');
  const [province, setProvince] = useState('');
  const [district, setDistrict] = useState('');
  const [commune, setCommune] = useState('');
  const [village, setVillage] = useState('');
  const [mapLocation, setMapLocation] = useState<MapLocation>();
  const [mapLink, setMapLink] = useState('');
  const lookupRef = useRef<AbortController | null>(null);
  const [api, contextHolder] = message.useMessage();

  useEffect(() => {
    if (!open) return;
    setCountry(initialValue?.country || 'Cambodia');
    setHouseNo(initialValue?.houseNo || '');
    setStreetNo(initialValue?.streetNo || '');
    setProvince(initialValue?.province || '');
    setDistrict(initialValue?.district || '');
    setCommune(initialValue?.commune || '');
    setVillage(initialValue?.village || '');
    setMapLocation(initialValue?.location);
    setMapLink('');
    return () => {
      lookupRef.current?.abort();
    };
  }, [open, initialValue]);

  const isCambodia = country === 'Cambodia';
  const khProvince = isCambodia
    ? khProvinces.find(p => normalizeDivision(p.en_name) === normalizeDivision(province) || p.name === province)
    : undefined;
  const districtOptions = khProvince ? getDistricts(khProvince.code) : [];
  const khDistrict = isCambodia
    ? districtOptions.find(d => normalizeDivision(d.en_name) === normalizeDivision(district) || d.name === district)
    : undefined;
  const communeOptions = khDistrict ? getCommunes(khDistrict.code) : [];
  const khCommune = isCambodia
    ? communeOptions.find(c => normalizeDivision(c.en_name) === normalizeDivision(commune) || c.name === commune)
    : undefined;
  const villageOptions = khCommune ? getVillages(khCommune.code) : [];

  const selectMapLocation = async (location: MapLocation) => {
    setMapLocation(location);
    lookupRef.current?.abort();
    const controller = new AbortController();
    lookupRef.current = controller;
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.lat}&lon=${location.lng}&zoom=18&addressdetails=1`,
        { signal: controller.signal },
      );
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!data.display_name) {
        api.info('No address found here. Enter the written address manually.');
        return;
      }
      const a = data.address || {};
      const values = Object.values(a).filter((v): v is string => typeof v === 'string');
      const khan = values.find(v => /\bkhan\b|ខណ្ឌ|ស្រុក/i.test(v));
      const sangkat = values.find(v => /\bsangkat\b|សង្កាត់|ឃុំ/i.test(v));
      const rawProvince = String(a.state || a.city || a.province || '');
      const rawDistrict = String(khan || a.city_district || a.district || a.county || a.borough || a.state_district || '');
      const rawCommune = String(
        sangkat || [a.suburb, a.quarter, a.neighbourhood, a.municipality, a.town].find(v => v && v !== rawDistrict) || '',
      );

      const matchedProvince = khProvinces.find(
        p => normalizeDivision(p.en_name) === normalizeDivision(rawProvince) || p.name === rawProvince,
      );
      const nextDistricts = matchedProvince ? getDistricts(matchedProvince.code) : [];
      const matchedDistrict = nextDistricts.find(
        d => normalizeDivision(d.en_name) === normalizeDivision(rawDistrict) || d.name === rawDistrict,
      );
      const nextCommunes = matchedDistrict ? getCommunes(matchedDistrict.code) : [];
      const matchedCommune = nextCommunes.find(
        c => normalizeDivision(c.en_name) === normalizeDivision(rawCommune) || c.name === rawCommune,
      );

      setHouseNo(String(a.house_number || ''));
      setStreetNo(String(a.road || ''));
      setProvince(matchedProvince?.en_name || rawProvince);
      setDistrict(matchedDistrict?.en_name || rawDistrict);
      setCommune(matchedCommune?.en_name || rawCommune);
      setVillage('');
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        api.info('Address lookup unavailable. You can still enter the address manually.');
      }
    }
  };

  const useMapLink = () => {
    const raw = mapLink.trim();
    if (!raw) {
      api.error('Paste a valid full map URL');
      return;
    }
    const point = extractMapCoordinates(raw);
    if (!point) {
      try {
        const url = new URL(raw);
        if (!/^(https:|http:)$/.test(url.protocol)) throw new Error();
        api.info('This link does not contain coordinates. Open short links in Maps, then copy the full location URL, or choose a pin on the map.');
      } catch {
        api.error('Paste a valid full map URL');
      }
      return;
    }
    void selectMapLocation(point);
  };

  const handleOk = () => {
    if (!country || !province.trim() || (isCambodia && (!district.trim() || !commune.trim()))) {
      api.warning(isCambodia ? 'Enter Country, Province, District and Commune' : 'Enter Country and Province');
      return;
    }
    onSave({
      country,
      houseNo: houseNo.trim(),
      streetNo: streetNo.trim(),
      province: khProvince?.en_name || province.trim(),
      district: khDistrict?.en_name || district.trim(),
      commune: khCommune?.en_name || commune.trim(),
      village: village.trim(),
      location: mapLocation,
    });
  };

  const provinceOptions = isCambodia
    ? khProvinces.map(p => ({ value: p.en_name, label: `${p.en_name} · ${p.name}` }))
    : State.getStatesOfCountry(Country.getAllCountries().find(c => c.name === country)?.isoCode || '').map(item => ({
        value: item.name,
        label: item.name,
      }));

  return (
    <Modal title={title} width={850} destroyOnClose open={open} onCancel={onCancel} onOk={handleOk}>
      {contextHolder}
      <div className="master-address-country">
        <label>
          <span className="master-required">*</span> Country
        </label>
        <Select
          showSearch
          optionFilterProp="label"
          value={country}
          onChange={nextCountry => {
            setCountry(nextCountry);
            setProvince('');
            setDistrict('');
            setCommune('');
            setVillage('');
            setMapLocation(undefined);
          }}
          options={Country.getAllCountries().map(item => ({ value: item.name, label: item.name }))}
        />
      </div>

      <h3 className="master-address-heading">Address (Latin)</h3>

      <div className="master-street-fields">
        <label>
          House #
          <Input placeholder="Please enter" value={houseNo} onChange={event => setHouseNo(event.target.value)} />
        </label>
        <label>
          Street #
          <Input
            placeholder="e.g. Chea Sophara Street (Street 598)"
            value={streetNo}
            onChange={event => setStreetNo(event.target.value)}
          />
        </label>
      </div>

      <div className="master-admin-fields">
        <label>
          <span className="master-required">*</span> Province
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Choose province"
            value={khProvince?.en_name || province || undefined}
            options={provinceOptions}
            onChange={value => {
              setProvince(value);
              setDistrict('');
              setCommune('');
              setVillage('');
            }}
          />
        </label>

        <label>
          <span className="master-required">*</span> District
          <Select
            showSearch
            optionFilterProp="label"
            disabled={!province || !isCambodia}
            placeholder={!province ? '—' : 'Choose district'}
            value={khDistrict?.en_name || district || undefined}
            options={districtOptions.map(d => ({ value: d.en_name, label: `${d.en_name} · ${d.name}` }))}
            onChange={value => {
              setDistrict(value);
              setCommune('');
              setVillage('');
            }}
          />
        </label>

        <label>
          <span className="master-required">*</span> Commune
          <Select
            showSearch
            optionFilterProp="label"
            disabled={!district || !isCambodia}
            placeholder={!district ? '—' : 'Choose commune'}
            value={khCommune?.en_name || commune || undefined}
            options={communeOptions.map(c => ({ value: c.en_name, label: `${c.en_name} · ${c.name}` }))}
            onChange={value => {
              setCommune(value);
              setVillage('');
            }}
          />
        </label>

        <label>
          Village
          <Select
            showSearch
            allowClear
            optionFilterProp="label"
            disabled={!khCommune || !isCambodia}
            placeholder="Choose village"
            value={village || undefined}
            onChange={value => setVillage(value || '')}
            options={villageOptions.map(v => ({ value: v.en_name, label: `${v.en_name} · ${v.name}` }))}
          />
        </label>
      </div>

      <AddressMap value={mapLocation} onChange={point => void selectMapLocation(point)} />

      <div className="master-map-link">
        <label>Paste map link</label>
        <div>
          <Input
            placeholder="Google Maps or OpenStreetMap full URL"
            value={mapLink}
            onChange={event => setMapLink(event.target.value)}
            onPressEnter={event => {
              event.preventDefault();
              useMapLink();
            }}
          />
          <Button onClick={useMapLink}>Use link</Button>
        </div>
      </div>
    </Modal>
  );
}
